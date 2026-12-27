const redisConfig = require('../config/redis');
const { AppError } = require('./error.middleware');

const IDEMPOTENCY_HEADER = 'Idempotency-Key';
const IDEMPOTENCY_TTL_SEC = 86_400; // 24 hours
const IN_PROGRESS_TTL_SEC = 30;
const KEY_REGEX = /^[A-Za-z0-9._:-]{8,128}$/;

const buildRedisKey = (userId, key) => `idempotency:${userId}:${key}`;

/**
 * Prevents duplicate trade execution on double-clicks or network retries.
 * Requires `Idempotency-Key` header and caches successful 2xx responses for 24h in Redis.
 */
const requireIdempotency = async (req, res, next) => {
  const rawKey = req.get(IDEMPOTENCY_HEADER);
  const key = typeof rawKey === 'string' ? rawKey.trim() : '';

  if (!key || !KEY_REGEX.test(key)) {
    return next(
      new AppError(
        'Valid Idempotency-Key header (8-128 characters) is required.',
        400,
        'IDEMPOTENCY_KEY_REQUIRED'
      )
    );
  }

  const userId = req.user?.userId || 'anonymous';
  const redisKey = buildRedisKey(userId, key);

  try {
    const existingRaw = await redisConfig.redis.get(redisKey);
    if (existingRaw) {
      const existing = JSON.parse(existingRaw);
      if (existing.state === 'COMPLETED') {
        res.set('X-Idempotent-Replay', 'true');
        return res.status(existing.statusCode).json(existing.body);
      }
      if (existing.state === 'IN_PROGRESS') {
        return next(
          new AppError(
            'A request with this Idempotency-Key is already in progress.',
            409,
            'IDEMPOTENCY_IN_PROGRESS'
          )
        );
      }
    }

    const acquired = await redisConfig.redis.set(
      redisKey,
      JSON.stringify({ state: 'IN_PROGRESS' }),
      'EX',
      IN_PROGRESS_TTL_SEC,
      'NX'
    );

    if (!acquired) {
      const recheckRaw = await redisConfig.redis.get(redisKey);
      if (recheckRaw) {
        const recheck = JSON.parse(recheckRaw);
        if (recheck.state === 'COMPLETED') {
          res.set('X-Idempotent-Replay', 'true');
          return res.status(recheck.statusCode).json(recheck.body);
        }
      }

      return next(
        new AppError(
          'A request with this Idempotency-Key is already in progress.',
          409,
          'IDEMPOTENCY_IN_PROGRESS'
        )
      );
    }

    req.idempotencyKey = key;

    let finalized = false;
    const originalJson = res.json.bind(res);

    res.json = async (body) => {
      finalized = true;
      const statusCode = res.statusCode || 200;

      try {
        if (statusCode >= 200 && statusCode < 300) {
          await redisConfig.redis.set(
            redisKey,
            JSON.stringify({ state: 'COMPLETED', statusCode, body }),
            'EX',
            IDEMPOTENCY_TTL_SEC
          );
        } else {
          await redisConfig.redis.del(redisKey);
        }
      } catch {
        // Best-effort cache write; do not block response delivery
      }

      return originalJson(body);
    };

    res.on('close', () => {
      if (!finalized) {
        redisConfig.redis.del(redisKey).catch(() => {});
      }
    });

    return next();
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  IDEMPOTENCY_HEADER,
  IDEMPOTENCY_TTL_SEC,
  IN_PROGRESS_TTL_SEC,
  requireIdempotency,
};
