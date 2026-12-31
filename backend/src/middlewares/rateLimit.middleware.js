const {
  rateLimit,
  ipKeyGenerator,
  MemoryStore,
} = require('express-rate-limit');
const { RedisStore } = require('rate-limit-redis');

const env = require('../config/env');
const redisConfig = require('../config/redis');

const TRADE_RATE_WINDOW_MS = 60_000;
const TRADE_RATE_MAX_REQUESTS = 10;
const FEEDBACK_RATE_WINDOW_MS = 10 * 60_000;
const FEEDBACK_RATE_MAX_REQUESTS = 5;

/**
 * Lazy store proxy so rateLimit() can be constructed at app initialization
 * without opening eager Redis connections during unit tests.
 */
const createLazyRateLimitStore = (prefix) => {
  let savedOptions = null;
  let redisStore = null;
  let memoryStore = null;

  const getActiveStore = () => {
    const canUseRedis =
      env.NODE_ENV !== 'test' && redisConfig.redis.status === 'ready';

    if (canUseRedis) {
      if (!redisStore) {
        redisStore = new RedisStore({
          sendCommand: (...args) => redisConfig.redis.call(...args),
          prefix,
        });
        if (savedOptions) redisStore.init(savedOptions);
      }
      return redisStore;
    }

    if (!memoryStore) {
      memoryStore = new MemoryStore();
      if (savedOptions) memoryStore.init(savedOptions);
    }
    return memoryStore;
  };

  return {
    init(options) {
      savedOptions = options;
    },
    increment(key) {
      return getActiveStore().increment(key);
    },
    decrement(key) {
      return getActiveStore().decrement(key);
    },
    resetKey(key) {
      return getActiveStore().resetKey(key);
    },
  };
};

const createScopedRateLimiter = ({ windowMs, limit, store, message }) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    store,
    keyGenerator: (req) =>
      req.user?.userId ? `user:${req.user.userId}` : ipKeyGenerator(req.ip),
    handler: (req, res) =>
      res.status(429).json({
        success: false,
        data: null,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message,
        },
      }),
  });

const createTradeRateLimiter = ({
  windowMs = TRADE_RATE_WINDOW_MS,
  limit = TRADE_RATE_MAX_REQUESTS,
  store,
} = {}) =>
  createScopedRateLimiter({
    windowMs,
    limit,
    store,
    message: `Too many trade requests. Maximum ${limit} trades per minute allowed.`,
  });

const createFeedbackRateLimiter = ({
  windowMs = FEEDBACK_RATE_WINDOW_MS,
  limit = FEEDBACK_RATE_MAX_REQUESTS,
  store,
} = {}) =>
  createScopedRateLimiter({
    windowMs,
    limit,
    store,
    message:
      'Too many feedback submissions. Please wait a few minutes before sending more.',
  });

const tradeRateLimiter = createTradeRateLimiter({
  store: createLazyRateLimitStore('rl:trade:'),
});

const feedbackRateLimiter = createFeedbackRateLimiter({
  store: createLazyRateLimitStore('rl:feedback:'),
});

module.exports = {
  TRADE_RATE_WINDOW_MS,
  TRADE_RATE_MAX_REQUESTS,
  FEEDBACK_RATE_WINDOW_MS,
  FEEDBACK_RATE_MAX_REQUESTS,
  createTradeRateLimiter,
  createFeedbackRateLimiter,
  tradeRateLimiter,
  feedbackRateLimiter,
};
