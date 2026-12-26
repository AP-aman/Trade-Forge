const Redis = require('ioredis');
const pino = require('pino');
const env = require('./env');

const logger = pino({
  name: 'redis',
  level: env.LOG_LEVEL,
});

const createRedisClient = (options = {}) => {
  const client = new Redis(env.REDIS_URL, {
    lazyConnect: true,
    enableReadyCheck: true,
    // Required for BullMQ compatibility and predictable retry handling
    maxRetriesPerRequest: null,
    retryStrategy(times) {
      if (times > 10) {
        return null;
      }
      return Math.min(times * 200, 2000);
    },
    ...options,
  });

  const label = options.connectionName || 'default';

  client.on('ready', () => {
    logger.info({ client: label }, 'Redis connected and ready');
  });

  client.on('error', (err) => {
    logger.error({ client: label, err }, 'Redis error');
  });

  client.on('close', () => {
    logger.warn({ client: label }, 'Redis connection closed');
  });

  return client;
};

const redis = createRedisClient({ connectionName: 'shared' });

const getRedisStatus = () => redis.status;

const connectRedis = async () => {
  if (redis.status === 'ready') {
    return redis;
  }

  await redis.connect();
  await redis.ping();
  return redis;
};

const disconnectRedis = async () => {
  if (redis.status === 'end' || redis.status === 'wait') {
    return;
  }

  try {
    await redis.quit();
  } catch {
    redis.disconnect();
  }
};

module.exports = {
  redis,
  createRedisClient,
  connectRedis,
  disconnectRedis,
  getRedisStatus,
};
