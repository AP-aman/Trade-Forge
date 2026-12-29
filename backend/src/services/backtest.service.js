const Decimal = require('decimal.js');

const { Strategy, BacktestResult, toDecimal128 } = require('../models');
const pricingService = require('./pricing.service');
const { AppError } = require('../middlewares/error.middleware');
const {
  getRequiredWarmupCandles,
  evaluateStrategySignals,
} = require('../utils/indicators');

const ZERO = new Decimal(0);
const HUNDRED = new Decimal(100);
const MAX_PROFIT_FACTOR = new Decimal('999.9999');

const PERIODS_PER_YEAR = Object.freeze({
  '1m': 365 * 24 * 60,
  '5m': 365 * 24 * 12,
  '15m': 365 * 24 * 4,
  '1h': 365 * 24,
  '1d': 365,
});

const loadOwnedStrategy = async (userId, strategyId) => {
  const strategy = await Strategy.findById(strategyId);
  if (!strategy) {
    throw new AppError('Strategy not found.', 404, 'STRATEGY_NOT_FOUND');
  }

  if (strategy.userId.toString() !== userId.toString()) {
    throw new AppError(
      'You do not have permission to access this strategy.',
      403,
      'FORBIDDEN'
    );
  }

  return strategy;
};

const computeSharpeRatio = (equityValues, interval) => {
  if (equityValues.length < 2) {
    return ZERO;
  }

  const returns = [];
  for (let i = 1; i < equityValues.length; i += 1) {
    const prev = equityValues[i - 1];
    if (prev.gt(0)) {
      returns.push(equityValues[i].minus(prev).div(prev));
    }
  }

  if (returns.length < 2) {
    return ZERO;
  }

  let sumR = ZERO;
  for (const r of returns) {
    sumR = sumR.plus(r);
  }
  const meanR = sumR.div(returns.length);

  let squaredDiffSum = ZERO;
  for (const r of returns) {
    const diff = r.minus(meanR);
    squaredDiffSum = squaredDiffSum.plus(diff.mul(diff));
  }

  const variance = squaredDiffSum.div(returns.length);
  const stdDev = variance.sqrt();
  if (stdDev.isZero()) {
    return ZERO;
  }

  const periodsPerYear = PERIODS_PER_YEAR[interval] || 365;
  const annualizationFactor = new Decimal(periodsPerYear).sqrt();
  return meanR.div(stdDev).mul(annualizationFactor);
};

/**
 * Simulates a strategy over historical OHLCV candles using Decimal.js,
 * computes quantitative metrics, and persists the report to BacktestResult.
 */
const simulateCandles = ({
  indicatorType,
  params,
  candles,
  interval = '1d',
  initialCapital = '100000.00',
}) => {
  if (!Array.isArray(candles) || candles.length < 2) {
    throw new AppError(
      'Insufficient candle data to run backtest.',
      400,
      'INSUFFICIENT_CANDLE_DATA'
    );
  }

  const requiredWarmup = getRequiredWarmupCandles(indicatorType, params);
  if (candles.length < requiredWarmup + 1) {
    throw new AppError(
      `Need at least ${requiredWarmup + 1} candles for ${indicatorType} parameters (received ${candles.length}).`,
      400,
      'INSUFFICIENT_CANDLE_DATA'
    );
  }

  const orderedCandles = [...candles].sort((a, b) => a.time - b.time);
  const closes = orderedCandles.map((c) => new Decimal(String(c.close)));
  const { signals } = evaluateStrategySignals(indicatorType, params, closes);

  const startingCash = new Decimal(String(initialCapital));
  let cash = startingCash;
  let holdings = ZERO;
  let entryCost = ZERO;
  let entryPrice = null;
  let entryTime = null;

  let peakEquity = startingCash;
  let maxDrawdown = ZERO;

  const equityCurve = [];
  const equityValues = [];
  const closedTrades = [];
  const executedTrades = [];

  for (let i = 0; i < orderedCandles.length; i += 1) {
    const candle = orderedCandles[i];
    const closePrice = closes[i];
    const signal = signals[i];
    const timestamp = new Date(Number(candle.time) * 1000);

    if (signal === 'BUY' && holdings.isZero() && cash.gt(0) && closePrice.gt(0)) {
      const qty = cash.div(closePrice).toDecimalPlaces(8, Decimal.ROUND_DOWN);
      if (qty.gt(0)) {
        const cost = qty.mul(closePrice).toDecimalPlaces(8, Decimal.ROUND_HALF_UP);
        cash = cash.minus(cost);
        holdings = qty;
        entryCost = cost;
        entryPrice = closePrice;
        entryTime = timestamp;

        executedTrades.push({
          side: 'BUY',
          price: closePrice.toFixed(2),
          quantity: qty.toFixed(8),
          totalAmount: cost.toFixed(2),
          timestamp: timestamp.toISOString(),
        });
      }
    } else if (signal === 'SELL' && holdings.gt(0)) {
      const proceeds = holdings
        .mul(closePrice)
        .toDecimalPlaces(8, Decimal.ROUND_HALF_UP);
      const pnl = proceeds.minus(entryCost);
      const returnPct = entryCost.gt(0)
        ? pnl.div(entryCost).mul(HUNDRED)
        : ZERO;

      cash = cash.plus(proceeds);

      closedTrades.push({
        entryPrice: entryPrice.toFixed(2),
        exitPrice: closePrice.toFixed(2),
        quantity: holdings.toFixed(8),
        pnl,
        returnPct: returnPct.toFixed(2),
        entryTime: entryTime.toISOString(),
        exitTime: timestamp.toISOString(),
      });

      executedTrades.push({
        side: 'SELL',
        price: closePrice.toFixed(2),
        quantity: holdings.toFixed(8),
        totalAmount: proceeds.toFixed(2),
        pnl: pnl.toFixed(2),
        timestamp: timestamp.toISOString(),
      });

      holdings = ZERO;
      entryCost = ZERO;
      entryPrice = null;
      entryTime = null;
    }

    const equity = cash
      .plus(holdings.mul(closePrice))
      .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

    if (equity.gt(peakEquity)) {
      peakEquity = equity;
    }

    if (peakEquity.gt(0)) {
      const drawdown = peakEquity.minus(equity).div(peakEquity).mul(HUNDRED);
      if (drawdown.gt(maxDrawdown)) {
        maxDrawdown = drawdown;
      }
    }

    equityValues.push(equity);
    equityCurve.push({
      timestamp,
      equity: equity.toFixed(2),
    });
  }

  const finalEquity = equityValues[equityValues.length - 1];
  const roi = startingCash.gt(0)
    ? finalEquity.minus(startingCash).div(startingCash).mul(HUNDRED)
    : ZERO;

  let winningTrades = 0;
  let losingTrades = 0;
  let grossProfit = ZERO;
  let grossLoss = ZERO;

  for (const trade of closedTrades) {
    if (trade.pnl.gt(0)) {
      winningTrades += 1;
      grossProfit = grossProfit.plus(trade.pnl);
    } else if (trade.pnl.lt(0)) {
      losingTrades += 1;
      grossLoss = grossLoss.plus(trade.pnl.abs());
    }
  }

  const winRate =
    closedTrades.length > 0
      ? new Decimal(winningTrades).div(closedTrades.length).mul(HUNDRED)
      : ZERO;

  let profitFactor = ZERO;
  if (grossLoss.gt(0)) {
    profitFactor = Decimal.min(
      MAX_PROFIT_FACTOR,
      grossProfit.div(grossLoss)
    );
  } else if (grossProfit.gt(0)) {
    profitFactor = MAX_PROFIT_FACTOR;
  }

  const sharpeRatio = computeSharpeRatio(equityValues, interval);

  return {
    dateRange: {
      from: equityCurve[0].timestamp,
      to: equityCurve[equityCurve.length - 1].timestamp,
    },
    metrics: {
      roi: roi.toFixed(2),
      winRate: winRate.toFixed(2),
      maxDrawdown: maxDrawdown.toFixed(2),
      sharpeRatio: sharpeRatio.toFixed(4),
      profitFactor: profitFactor.toFixed(4),
    },
    equityCurve,
    summary: {
      candlesAnalyzed: orderedCandles.length,
      initialCapital: startingCash.toFixed(2),
      finalEquity: finalEquity.toFixed(2),
      totalSignalsExecuted: executedTrades.length,
      closedTradesCount: closedTrades.length,
      winningTrades,
      losingTrades,
      openPositionHeld: holdings.gt(0),
      trades: executedTrades,
    },
  };
};

const runBacktest = async (userId, strategyId, options = {}) => {
  const strategy = await loadOwnedStrategy(userId, strategyId);
  const interval = options.interval || strategy.params?.interval || '1d';
  const limit = Number(options.limit || 100);
  const initialCapital = options.initialCapital || '100000.00';

  const candlePayload = await pricingService.getHistoricalCandles(
    strategy.symbol,
    interval,
    limit
  );

  const simulation = simulateCandles({
    indicatorType: strategy.indicatorType,
    params: strategy.params,
    candles: candlePayload.candles,
    interval,
    initialCapital,
  });

  const saved = await BacktestResult.create({
    userId,
    strategyId: strategy._id,
    dateRange: simulation.dateRange,
    roi: toDecimal128(simulation.metrics.roi),
    winRate: toDecimal128(simulation.metrics.winRate),
    maxDrawdown: toDecimal128(simulation.metrics.maxDrawdown),
    sharpeRatio: toDecimal128(simulation.metrics.sharpeRatio),
    profitFactor: toDecimal128(simulation.metrics.profitFactor),
    equityCurve: simulation.equityCurve.map((pt) => ({
      timestamp: pt.timestamp,
      equity: toDecimal128(pt.equity),
    })),
  });

  return {
    backtest: saved.toJSON(),
    summary: {
      symbol: strategy.symbol,
      indicatorType: strategy.indicatorType,
      interval,
      candleSource: candlePayload.source,
      isSimulatedCandles: candlePayload.isSimulated,
      ...simulation.summary,
    },
  };
};

const getStrategyBacktests = async (userId, strategyId, limit = 20) => {
  await loadOwnedStrategy(userId, strategyId);

  const reports = await BacktestResult.find({ userId, strategyId })
    .sort({ createdAt: -1 })
    .limit(limit);

  return {
    backtests: reports.map((r) => r.toJSON()),
  };
};

const listUserBacktests = async (userId, limit = 20) => {
  const reports = await BacktestResult.find({ userId })
    .populate('strategyId', 'name symbol indicatorType isActive')
    .sort({ createdAt: -1 })
    .limit(limit);

  return {
    backtests: reports.map((r) => r.toJSON()),
  };
};

module.exports = {
  simulateCandles,
  runBacktest,
  getStrategyBacktests,
  listUserBacktests,
};
