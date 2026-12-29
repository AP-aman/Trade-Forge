const Decimal = require('decimal.js');

const ZERO = new Decimal(0);
const FIFTY = new Decimal(50);
const HUNDRED = new Decimal(100);

/**
 * Normalizes an array of numeric strings, numbers, or Decimal instances into Decimal[].
 */
const toDecimalSeries = (values) => {
  if (!Array.isArray(values)) {
    throw new Error('Close price series must be an array');
  }

  return values.map((val, idx) => {
    try {
      const dec = Decimal.isDecimal(val) ? val : new Decimal(String(val));
      if (!dec.isFinite() || dec.lt(0)) {
        throw new Error('Price must be finite and non-negative');
      }
      return dec;
    } catch (err) {
      throw new Error(`Invalid price value at index ${idx}: ${err.message}`);
    }
  });
};

const computeWindowMean = (series, startIdx, period) => {
  let sum = ZERO;
  for (let j = startIdx; j < startIdx + period; j += 1) {
    sum = sum.plus(series[j]);
  }
  return sum.div(period);
};

/**
 * Calculates Simple Moving Average (SMA) strictly with Decimal.js.
 * Indices prior to (period - 1) return null.
 */
const calculateSMA = (closes, period) => {
  if (!Number.isInteger(period) || period < 1) {
    throw new Error('SMA period must be a positive integer');
  }

  const series = toDecimalSeries(closes);
  const result = new Array(series.length).fill(null);

  for (let i = period - 1; i < series.length; i += 1) {
    result[i] = computeWindowMean(series, i - period + 1, period);
  }

  return result;
};

/**
 * Calculates Exponential Moving Average (EMA) strictly with Decimal.js.
 * Seeds at index (period - 1) with the initial SMA and applies k = 2 / (period + 1).
 */
const calculateEMA = (closes, period) => {
  if (!Number.isInteger(period) || period < 1) {
    throw new Error('EMA period must be a positive integer');
  }

  const series = toDecimalSeries(closes);
  const result = new Array(series.length).fill(null);
  if (series.length < period) {
    return result;
  }

  const multiplier = new Decimal(2).div(period + 1);
  const oneMinusK = new Decimal(1).minus(multiplier);

  let prevEma = computeWindowMean(series, 0, period);
  result[period - 1] = prevEma;

  for (let i = period; i < series.length; i += 1) {
    prevEma = series[i].mul(multiplier).plus(prevEma.mul(oneMinusK));
    result[i] = prevEma;
  }

  return result;
};

const rsiFromAverages = (avgGain, avgLoss) => {
  if (avgLoss.isZero()) {
    return avgGain.isZero() ? FIFTY : HUNDRED;
  }
  const rs = avgGain.div(avgLoss);
  return HUNDRED.minus(HUNDRED.div(new Decimal(1).plus(rs)));
};

/**
 * Calculates Wilder's Relative Strength Index (RSI) strictly with Decimal.js.
 * Indices prior to `period` return null.
 */
const calculateRSI = (closes, period = 14) => {
  if (!Number.isInteger(period) || period < 1) {
    throw new Error('RSI period must be a positive integer');
  }

  const series = toDecimalSeries(closes);
  const result = new Array(series.length).fill(null);
  if (series.length <= period) {
    return result;
  }

  let gainSum = ZERO;
  let lossSum = ZERO;

  for (let i = 1; i <= period; i += 1) {
    const delta = series[i].minus(series[i - 1]);
    if (delta.gt(0)) {
      gainSum = gainSum.plus(delta);
    } else if (delta.lt(0)) {
      lossSum = lossSum.plus(delta.abs());
    }
  }

  let avgGain = gainSum.div(period);
  let avgLoss = lossSum.div(period);
  result[period] = rsiFromAverages(avgGain, avgLoss);

  const periodDec = new Decimal(period);
  const smoothWeight = new Decimal(period - 1);

  for (let i = period + 1; i < series.length; i += 1) {
    const delta = series[i].minus(series[i - 1]);
    const gain = delta.gt(0) ? delta : ZERO;
    const loss = delta.lt(0) ? delta.abs() : ZERO;

    avgGain = avgGain.mul(smoothWeight).plus(gain).div(periodDec);
    avgLoss = avgLoss.mul(smoothWeight).plus(loss).div(periodDec);
    result[i] = rsiFromAverages(avgGain, avgLoss);
  }

  return result;
};

/**
 * Calculates Bollinger Bands (middle SMA +/- k * population stdDev) with Decimal.js.
 */
const calculateBollingerBands = (
  closes,
  period = 20,
  stdDevMultiplier = 2
) => {
  if (!Number.isInteger(period) || period < 2) {
    throw new Error('Bollinger period must be an integer >= 2');
  }

  const k = new Decimal(String(stdDevMultiplier));
  if (!k.isFinite() || k.lte(0)) {
    throw new Error('Bollinger stdDev multiplier must be > 0');
  }

  const series = toDecimalSeries(closes);
  const upper = new Array(series.length).fill(null);
  const middle = new Array(series.length).fill(null);
  const lower = new Array(series.length).fill(null);

  for (let i = period - 1; i < series.length; i += 1) {
    const startIdx = i - period + 1;
    const mean = computeWindowMean(series, startIdx, period);

    let squaredDiffSum = ZERO;
    for (let j = startIdx; j < startIdx + period; j += 1) {
      const diff = series[j].minus(mean);
      squaredDiffSum = squaredDiffSum.plus(diff.mul(diff));
    }

    const stdDev = squaredDiffSum.div(period).sqrt();
    const offset = stdDev.mul(k);

    middle[i] = mean;
    upper[i] = mean.plus(offset);
    lower[i] = mean.minus(offset);
  }

  return { upper, middle, lower };
};

const evaluateCrossoverSignals = (fastSeries, slowSeries) =>
  fastSeries.map((fastVal, idx) => {
    const slowVal = slowSeries[idx];
    if (
      idx === 0 ||
      fastVal === null ||
      slowVal === null ||
      fastSeries[idx - 1] === null ||
      slowSeries[idx - 1] === null
    ) {
      return 'HOLD';
    }

    const prevFast = fastSeries[idx - 1];
    const prevSlow = slowSeries[idx - 1];

    if (prevFast.lte(prevSlow) && fastVal.gt(slowVal)) {
      return 'BUY';
    }
    if (prevFast.gte(prevSlow) && fastVal.lt(slowVal)) {
      return 'SELL';
    }
    return 'HOLD';
  });

/**
 * Computes minimum candle history needed before an indicator emits valid signals.
 */
const getRequiredWarmupCandles = (indicatorType, params = {}) => {
  const type = String(indicatorType || '').toUpperCase();
  if (type === 'SMA' || type === 'EMA') {
    const longWindow = Number(params.longWindow || 20);
    return longWindow + 1;
  }
  if (type === 'RSI') {
    return Number(params.period || 14) + 1;
  }
  if (type === 'BOLLINGER') {
    return Number(params.period || 20);
  }
  throw new Error(`Unsupported indicatorType: ${indicatorType}`);
};

/**
 * Generates BUY / SELL / HOLD signals per bar for SMA, EMA, RSI, or BOLLINGER.
 */
const evaluateStrategySignals = (indicatorType, params = {}, closes = []) => {
  const type = String(indicatorType || '').toUpperCase();
  const series = toDecimalSeries(closes);

  if (type === 'SMA' || type === 'EMA') {
    const shortWindow = Number(params.shortWindow ?? 5);
    const longWindow = Number(params.longWindow ?? 20);
    const calcFn = type === 'SMA' ? calculateSMA : calculateEMA;

    const fast = calcFn(series, shortWindow);
    const slow = calcFn(series, longWindow);
    const signals = evaluateCrossoverSignals(fast, slow);
    const lastIdx = signals.length - 1;

    return {
      signals,
      latestSignal: lastIdx >= 0 ? signals[lastIdx] : 'HOLD',
      latestIndicators:
        lastIdx >= 0 && fast[lastIdx] && slow[lastIdx]
          ? {
              fast: fast[lastIdx].toFixed(4),
              slow: slow[lastIdx].toFixed(4),
            }
          : null,
    };
  }

  if (type === 'RSI') {
    const period = Number(params.period ?? 14);
    const oversold = new Decimal(String(params.oversold ?? 30));
    const overbought = new Decimal(String(params.overbought ?? 70));

    const rsiValues = calculateRSI(series, period);
    const signals = rsiValues.map((val) => {
      if (val === null) return 'HOLD';
      if (val.lt(oversold)) return 'BUY';
      if (val.gt(overbought)) return 'SELL';
      return 'HOLD';
    });

    const lastIdx = signals.length - 1;
    return {
      signals,
      latestSignal: lastIdx >= 0 ? signals[lastIdx] : 'HOLD',
      latestIndicators:
        lastIdx >= 0 && rsiValues[lastIdx]
          ? { rsi: rsiValues[lastIdx].toFixed(2) }
          : null,
    };
  }

  if (type === 'BOLLINGER') {
    const period = Number(params.period ?? 20);
    const stdDev = params.stdDev ?? 2;
    const bands = calculateBollingerBands(series, period, stdDev);

    const signals = series.map((closePrice, idx) => {
      const upper = bands.upper[idx];
      const lower = bands.lower[idx];
      if (upper === null || lower === null) return 'HOLD';
      if (closePrice.lt(lower)) return 'BUY';
      if (closePrice.gt(upper)) return 'SELL';
      return 'HOLD';
    });

    const lastIdx = signals.length - 1;
    return {
      signals,
      latestSignal: lastIdx >= 0 ? signals[lastIdx] : 'HOLD',
      latestIndicators:
        lastIdx >= 0 && bands.middle[lastIdx]
          ? {
              upper: bands.upper[lastIdx].toFixed(2),
              middle: bands.middle[lastIdx].toFixed(2),
              lower: bands.lower[lastIdx].toFixed(2),
            }
          : null,
    };
  }

  throw new Error(`Unsupported indicatorType: ${indicatorType}`);
};

module.exports = {
  toDecimalSeries,
  calculateSMA,
  calculateEMA,
  calculateRSI,
  calculateBollingerBands,
  getRequiredWarmupCandles,
  evaluateStrategySignals,
};
