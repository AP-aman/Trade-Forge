const { Queue, Worker } = require('bullmq');
const Decimal = require('decimal.js');
const pino = require('pino');

const env = require('../config/env');
const redisConfig = require('../config/redis');

const logger = pino({
  name: 'post-trade-worker',
  level: env.LOG_LEVEL,
});

const POST_TRADE_QUEUE_NAME = 'trade-post-processing';
const NOTIFICATION_KEY_PREFIX = 'notifications:';
const TRADER_STATS_KEY_PREFIX = 'stats:trader:';
const MAX_NOTIFICATIONS_PER_USER = 20;
const NOTIFICATION_TTL_SEC = 7 * 24 * 60 * 60;

let postTradeQueue = null;
let queueConnection = null;
let postTradeWorker = null;
let workerConnection = null;

/**
 * Consumer processor: updates trader volume stats and stores a notification alert in Redis.
 */
const processPostTradeJob = async (job) => {
  const {
    orderId,
    userId,
    symbol,
    side,
    orderType,
    price,
    quantity,
    totalAmount,
    filledAt,
  } = job.data;

  const uid = String(userId);
  const statsKey = `${TRADER_STATS_KEY_PREFIX}${uid}`;
  const notifKey = `${NOTIFICATION_KEY_PREFIX}${uid}`;

  const existingVolume = await redisConfig.redis.hget(statsKey, 'totalVolume');
  const nextVolume = new Decimal(existingVolume || '0')
    .plus(new Decimal(String(totalAmount || '0')))
    .toDecimalPlaces(8, Decimal.ROUND_HALF_UP)
    .toFixed();

  await redisConfig.redis.hincrby(statsKey, 'tradeCount', 1);
  await redisConfig.redis.hset(statsKey, {
    totalVolume: nextVolume,
    lastSymbol: symbol,
    lastSide: side,
    lastTradedAt: filledAt || new Date().toISOString(),
  });

  const notification = {
    type: 'TRADE_FILLED',
    orderId: String(orderId),
    symbol,
    side,
    orderType,
    price: String(price),
    quantity: String(quantity),
    totalAmount: String(totalAmount),
    createdAt: filledAt || new Date().toISOString(),
  };

  await redisConfig.redis.lpush(notifKey, JSON.stringify(notification));
  await redisConfig.redis.ltrim(notifKey, 0, MAX_NOTIFICATIONS_PER_USER - 1);
  await redisConfig.redis.expire(notifKey, NOTIFICATION_TTL_SEC);

  logger.info(
    { jobId: job.id, orderId, userId: uid, symbol, side, totalAmount },
    'Post-trade job processed'
  );

  return { notification, totalVolume: nextVolume };
};

const ensurePostTradeQueue = async () => {
  if (postTradeQueue) return postTradeQueue;
  if (env.NODE_ENV === 'test' || redisConfig.redis.status !== 'ready') {
    return null;
  }

  queueConnection = redisConfig.createRedisClient({
    connectionName: 'bullmq-post-trade-queue',
  });
  await queueConnection.connect();

  postTradeQueue = new Queue(POST_TRADE_QUEUE_NAME, {
    connection: queueConnection,
  });

  return postTradeQueue;
};

/**
 * Producer helper: enqueues post-trade analytics/alerts without blocking HTTP trade responses.
 */
const enqueuePostTradeJob = async (payload) => {
  try {
    const queue = await ensurePostTradeQueue();
    if (!queue) return null;

    const job = await queue.add('tradeCompleted', payload, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 1000 },
      removeOnComplete: 100,
      removeOnFail: 200,
    });

    return job;
  } catch (err) {
    logger.warn({ err, orderId: payload?.orderId }, 'Failed to enqueue post-trade job');
    return null;
  }
};

const startPostTradeWorker = async ({
  queueOverride,
  workerOverride,
} = {}) => {
  if (queueOverride) postTradeQueue = queueOverride;
  if (workerOverride) {
    postTradeWorker = workerOverride;
    return postTradeWorker;
  }

  if (postTradeWorker) return postTradeWorker;

  await ensurePostTradeQueue();

  workerConnection = redisConfig.createRedisClient({
    connectionName: 'bullmq-post-trade-worker',
  });
  await workerConnection.connect();

  postTradeWorker = new Worker(POST_TRADE_QUEUE_NAME, processPostTradeJob, {
    connection: workerConnection,
    concurrency: 5,
  });

  postTradeWorker.on('failed', (job, err) => {
    logger.error({ jobId: job?.id, err }, 'Post-trade BullMQ job failed');
  });

  await postTradeWorker.waitUntilReady();
  logger.info({ queue: POST_TRADE_QUEUE_NAME }, 'BullMQ post-trade worker ready');

  return postTradeWorker;
};

const closeConnectionSafely = async (conn) => {
  if (!conn) return;
  try {
    if (conn.status === 'ready') {
      await conn.quit();
    } else {
      conn.disconnect();
    }
  } catch {
    conn.disconnect();
  }
};

const closePostTradeWorker = async () => {
  if (postTradeWorker) {
    await postTradeWorker.close().catch(() => {});
    postTradeWorker = null;
  }
  if (postTradeQueue) {
    await postTradeQueue.close().catch(() => {});
    postTradeQueue = null;
  }

  await closeConnectionSafely(workerConnection);
  workerConnection = null;

  await closeConnectionSafely(queueConnection);
  queueConnection = null;

  logger.info('BullMQ post-trade worker closed');
};

const getPostTradeQueueStats = async () => {
  if (!postTradeQueue || typeof postTradeQueue.getJobCounts !== 'function') {
    return {
      queueName: POST_TRADE_QUEUE_NAME,
      status: 'inactive',
      waiting: 0,
      active: 0,
      completed: 0,
      failed: 0,
    };
  }

  try {
    const counts = await postTradeQueue.getJobCounts(
      'waiting',
      'active',
      'completed',
      'failed'
    );
    return {
      queueName: POST_TRADE_QUEUE_NAME,
      status: 'ready',
      waiting: counts.waiting || 0,
      active: counts.active || 0,
      completed: counts.completed || 0,
      failed: counts.failed || 0,
    };
  } catch {
    return {
      queueName: POST_TRADE_QUEUE_NAME,
      status: 'unavailable',
      waiting: 0,
      active: 0,
      completed: 0,
      failed: 0,
    };
  }
};

module.exports = {
  POST_TRADE_QUEUE_NAME,
  NOTIFICATION_KEY_PREFIX,
  TRADER_STATS_KEY_PREFIX,
  processPostTradeJob,
  enqueuePostTradeJob,
  startPostTradeWorker,
  closePostTradeWorker,
  getPostTradeQueueStats,
};
