const crypto = require('crypto');
const Decimal = require('decimal.js');
const pino = require('pino');

const env = require('../config/env');
const { redis } = require('../config/redis');
const { Strategy, Wallet, Asset, decimalToString } = require('../models');
const pricingService = require('./pricing.service');
const tradeService = require('./trade.service');
const { AppError } = require('../middlewares/error.middleware');
const { parseIndicatorParams } = require('../validations/strategy.validation');
const {
  getRequiredWarmupCandles,
  evaluateStrategySignals,
} = require('../utils/indicators');

const logger = pino({
  name: 'strategy-service',
  level: env.LOG_LEVEL,
});

const ALGO_COOLDOWN_PREFIX = 'algo:cooldown:';

const assertStrategyOwnership = async (userId, strategyId) => {
  const strategy = await Strategy.findById(strategyId);
  if (!strategy) {
    throw new AppError('Strategy not found.', 404, 'STRATEGY_NOT_FOUND');
  }

  if (strategy.userId.toString() !== userId.toString()) {
    throw new AppError(
      'You do not have permission to modify this strategy.',
      403,
      'FORBIDDEN'
    );
  }

  return strategy;
};

const clearStrategyCooldown = async (strategyId) => {
  try {
    await redis.del(`${ALGO_COOLDOWN_PREFIX}${strategyId.toString()}`);
  } catch (err) {
    logger.warn({ err, strategyId }, 'Failed to clear algo cooldown key');
  }
};

const createStrategy = async (userId, payload) => {
  pricingService.getAssetMeta(payload.symbol);

  const strategy = await Strategy.create({
    userId,
    name: payload.name,
    symbol: payload.symbol,
    indicatorType: payload.indicatorType,
    params: payload.params,
    isActive: false,
  });

  return strategy.toJSON();
};

const listStrategies = async (userId) => {
  const strategies = await Strategy.find({ userId }).sort({ createdAt: -1 });
  return {
    strategies: strategies.map((s) => s.toJSON()),
  };
};

const getStrategyById = async (userId, strategyId) => {
  const strategy = await assertStrategyOwnership(userId, strategyId);
  return strategy.toJSON();
};

const updateStrategy = async (userId, strategyId, patch) => {
  const strategy = await assertStrategyOwnership(userId, strategyId);

  if (patch.symbol !== undefined) {
    pricingService.getAssetMeta(patch.symbol);
    strategy.symbol = patch.symbol;
  }
  if (patch.name !== undefined) {
    strategy.name = patch.name;
  }

  const nextIndicatorType = patch.indicatorType || strategy.indicatorType;
  if (patch.indicatorType !== undefined || patch.params !== undefined) {
    const mergedParams =
      patch.indicatorType && patch.indicatorType !== strategy.indicatorType
        ? patch.params || {}
        : { ...(strategy.params || {}), ...(patch.params || {}) };

    strategy.indicatorType = nextIndicatorType;
    strategy.params = parseIndicatorParams(nextIndicatorType, mergedParams);
  }

  await strategy.save();
  return strategy.toJSON();
};

const toggleStrategy = async (userId, strategyId, desiredState) => {
  const strategy = await assertStrategyOwnership(userId, strategyId);
  const nextActive =
    typeof desiredState === 'boolean' ? desiredState : !strategy.isActive;

  strategy.isActive = nextActive;
  await strategy.save();

  if (!nextActive) {
    await clearStrategyCooldown(strategy._id);
  }

  return strategy.toJSON();
};

const deleteStrategy = async (userId, strategyId) => {
  const strategy = await assertStrategyOwnership(userId, strategyId);
  await Strategy.deleteOne({ _id: strategy._id, userId });
  await clearStrategyCooldown(strategy._id);

  return {
    deletedStrategyId: strategy._id.toString(),
  };
};

const hasCapacityForSignal = async (strategy, signal, livePriceStr) => {
  const qty = new Decimal(String(strategy.params?.orderQuantity || '0.1'));

  if (signal === 'BUY') {
    const wallet = await Wallet.findOne({ userId: strategy.userId });
    if (!wallet) return false;

    const available = new Decimal(decimalToString(wallet.balance) || '0');
    const estimatedCost = new Decimal(String(livePriceStr)).mul(qty);
    return available.gte(estimatedCost);
  }

  if (signal === 'SELL') {
    const asset = await Asset.findOne({
      userId: strategy.userId,
      symbol: strategy.symbol,
    });
    if (!asset) return false;

    const held = new Decimal(decimalToString(asset.quantity) || '0');
    return held.gte(qty);
  }

  return false;
};

/**
 * Evaluates all active algo strategies against latest price ticks (called every 3s by poller).
 * Uses Redis NX cooldown locks and reuses ACID tradeService.placeTrade().
 */
const evaluateActiveStrategiesForTicks = async (ticks = []) => {
  if (!Array.isArray(ticks) || ticks.length === 0) {
    return { evaluated: 0, triggered: 0, executed: 0, skipped: 0 };
  }

  const tickMap = new Map(ticks.map((t) => [t.symbol, t]));
  const activeStrategies = await Strategy.find({ isActive: true });

  if (!activeStrategies || activeStrategies.length === 0) {
    return { evaluated: 0, triggered: 0, executed: 0, skipped: 0 };
  }

  const candleCache = new Map();
  let evaluated = 0;
  let triggered = 0;
  let executed = 0;
  let skipped = 0;

  for (const strategy of activeStrategies) {
    const tick = tickMap.get(strategy.symbol);
    if (!tick) {
      skipped += 1;
      continue;
    }

    evaluated += 1;

    try {
      const interval = strategy.params?.interval || '1d';
      const quantity = String(strategy.params?.orderQuantity || '0.1');
      const cooldownSeconds = Number(strategy.params?.cooldownSeconds || 60);
      const warmup = getRequiredWarmupCandles(
        strategy.indicatorType,
        strategy.params
      );
      const candleLimit = Math.min(200, Math.max(40, warmup + 10));

      const cacheKey = `${strategy.symbol}:${interval}:${candleLimit}`;
      let candlePayload = candleCache.get(cacheKey);
      if (!candlePayload) {
        candlePayload = await pricingService.getHistoricalCandles(
          strategy.symbol,
          interval,
          candleLimit
        );
        candleCache.set(cacheKey, candlePayload);
      }

      const closes = [
        ...candlePayload.candles.map((c) => c.close),
        tick.price,
      ];
      const { latestSignal } = evaluateStrategySignals(
        strategy.indicatorType,
        strategy.params,
        closes
      );

      if (latestSignal === 'HOLD') {
        skipped += 1;
        continue;
      }

      triggered += 1;

      const canExecute = await hasCapacityForSignal(
        strategy,
        latestSignal,
        tick.price
      );
      if (!canExecute) {
        skipped += 1;
        continue;
      }

      const cooldownKey = `${ALGO_COOLDOWN_PREFIX}${strategy._id.toString()}`;
      const lockAcquired = await redis.set(
        cooldownKey,
        latestSignal,
        'EX',
        cooldownSeconds,
        'NX'
      );

      if (lockAcquired !== 'OK') {
        skipped += 1;
        continue;
      }

      const idempotencyKey = `algo-${strategy._id.toString()}-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;

      try {
        await tradeService.placeTrade({
          userId: strategy.userId,
          symbol: strategy.symbol,
          side: latestSignal,
          orderType: 'MARKET',
          quantity,
          idempotencyKey,
        });
        executed += 1;
        logger.info(
          {
            strategyId: strategy._id.toString(),
            symbol: strategy.symbol,
            side: latestSignal,
            quantity,
            price: tick.price,
          },
          'Algo strategy executed automated trade'
        );
      } catch (tradeErr) {
        await redis.del(cooldownKey).catch(() => {});
        skipped += 1;
        logger.warn(
          { err: tradeErr, strategyId: strategy._id.toString() },
          'Algo automated trade skipped due to execution guard'
        );
      }
    } catch (err) {
      skipped += 1;
      logger.error(
        { err, strategyId: strategy._id?.toString() },
        'Error evaluating active algo strategy'
      );
    }
  }

  return { evaluated, triggered, executed, skipped };
};

module.exports = {
  createStrategy,
  listStrategies,
  getStrategyById,
  updateStrategy,
  toggleStrategy,
  deleteStrategy,
  evaluateActiveStrategiesForTicks,
};
