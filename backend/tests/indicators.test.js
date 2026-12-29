const Decimal = require('decimal.js');

const {
  calculateSMA,
  calculateEMA,
  calculateRSI,
  calculateBollingerBands,
  evaluateStrategySignals,
} = require('../src/utils/indicators');

describe('Decimal.js Technical Indicator Engine (Phase 8)', () => {
  test('calculateSMA computes exact Decimal averages without float drift', () => {
    const closes = ['0.1', '0.2', '0.3', '0.4', '0.5'];
    const sma = calculateSMA(closes, 3);

    expect(sma[0]).toBeNull();
    expect(sma[1]).toBeNull();
    expect(sma[2].toFixed(4)).toBe('0.2000');
    expect(sma[3].toFixed(4)).toBe('0.3000');
    expect(sma[4].toFixed(4)).toBe('0.4000');
  });

  test('calculateEMA seeds with SMA and weights recent prices with k = 2/(n+1)', () => {
    const closes = ['10', '20', '30', '40'];
    const ema = calculateEMA(closes, 2);

    // Period = 2 => k = 2/3
    // idx 1 seed = (10 + 20) / 2 = 15
    // idx 2 = 30*(2/3) + 15*(1/3) = 25
    // idx 3 = 40*(2/3) + 25*(1/3) = 35
    expect(ema[0]).toBeNull();
    expect(ema[1].toFixed(4)).toBe('15.0000');
    expect(ema[2].toFixed(4)).toBe('25.0000');
    expect(ema[3].toFixed(4)).toBe('35.0000');
  });

  test('calculateRSI handles strong uptrend, downtrend, and flat series safely', () => {
    const up = ['100', '102', '104', '106', '108', '110'];
    const upRsi = calculateRSI(up, 3);
    expect(upRsi[2]).toBeNull();
    expect(upRsi[3].toFixed(2)).toBe('100.00');
    expect(upRsi[5].toFixed(2)).toBe('100.00');

    const down = ['110', '108', '106', '104', '102', '100'];
    const downRsi = calculateRSI(down, 3);
    expect(downRsi[5].toFixed(2)).toBe('0.00');

    const flat = ['100', '100', '100', '100', '100'];
    const flatRsi = calculateRSI(flat, 3);
    expect(flatRsi[4].toFixed(2)).toBe('50.00');
  });

  test('calculateBollingerBands returns symmetric upper/lower bands around SMA', () => {
    // Window [10, 20]: mean=15, stdDev=5 => upper=25, lower=5 for k=2
    const closes = ['10', '20', '20', '20'];
    const { upper, middle, lower } = calculateBollingerBands(closes, 2, 2);

    expect(middle[0]).toBeNull();
    expect(middle[1].toFixed(2)).toBe('15.00');
    expect(upper[1].toFixed(2)).toBe('25.00');
    expect(lower[1].toFixed(2)).toBe('5.00');

    // Flat window [20, 20]: stdDev=0 => upper=middle=lower=20
    expect(upper[3].toFixed(2)).toBe('20.00');
    expect(lower[3].toFixed(2)).toBe('20.00');
  });

  test('evaluateStrategySignals emits bullish and bearish SMA/EMA crossover signals', () => {
    // Downtrend followed by sharp rally: short(2) crosses above long(4), then drops below
    const closes = ['100', '100', '90', '80', '80', '110', '120', '70', '60'];
    const { signals: smaSignals } = evaluateStrategySignals(
      'SMA',
      { shortWindow: 2, longWindow: 4 },
      closes
    );
    const { signals: emaSignals } = evaluateStrategySignals(
      'EMA',
      { shortWindow: 2, longWindow: 4 },
      closes
    );

    expect(smaSignals).toContain('BUY');
    expect(smaSignals).toContain('SELL');
    expect(emaSignals).toContain('BUY');
    expect(emaSignals).toContain('SELL');
  });

  test('evaluateStrategySignals handles RSI oversold/overbought and Bollinger breakouts', () => {
    const dipSeries = ['100', '95', '90', '85', '80'];
    const rsiOut = evaluateStrategySignals(
      'RSI',
      { period: 3, oversold: 30, overbought: 70 },
      dipSeries
    );
    expect(rsiOut.latestSignal).toBe('BUY');
    expect(new Decimal(rsiOut.latestIndicators.rsi).lt(30)).toBe(true);

    const breakoutSeries = ['100', '100', '100', '100', '130'];
    const bbOut = evaluateStrategySignals(
      'BOLLINGER',
      { period: 4, stdDev: 1 },
      breakoutSeries
    );
    expect(bbOut.latestSignal).toBe('SELL');
  });
});
