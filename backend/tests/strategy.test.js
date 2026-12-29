process.env.NODE_ENV = 'test';
process.env.PORT = '5000';
process.env.LOG_LEVEL = 'silent';
process.env.MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/tradeforge_test';
process.env.REDIS_URL = process.env.REDIS_URL || 'redis://127.0.0.1:6379';
process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'test_jwt_secret_key_for_jest_suite_32chars';

const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const env = require('../src/config/env');
const redisConfig = require('../src/config/redis');
const { app } = require('../src/app');
const {
  Wallet,
  Asset,
  Strategy,
  BacktestResult,
  toDecimal128,
} = require('../src/models');
const pricingService = require('../src/services/pricing.service');
const tradeService = require('../src/services/trade.service');
const strategyService = require('../src/services/strategy.service');
const { AUTH_COOKIE_NAME } = require('../src/middlewares/auth.middleware');

const makeAuthCookie = (userId, role = 'user') => {
  const token = jwt.sign({ sub: userId.toString(), role }, env.JWT_SECRET, {
    expiresIn: '1h',
  });
  return [`${AUTH_COOKIE_NAME}=${token}`];
};

const makeCandleSeries = (closes, intervalSec = 86400) => {
  const start = 1700000000;
  return closes.map((close, idx) => ({
    time: start + idx * intervalSec,
    open: String(close),
    high: String(close),
    low: String(close),
    close: String(close),
    volume: '500.00',
  }));
};

describe('Algo Strategies & Quantitative Backtesting (Phase 8)', () => {
  const memoryRedis = new Map();

  beforeEach(() => {
    memoryRedis.clear();
    jest.restoreAllMocks();

    jest
      .spyOn(redisConfig.redis, 'set')
      .mockImplementation(async (key, value, ...args) => {
        const hasNx = args.includes('NX');
        if (hasNx && memoryRedis.has(key)) {
          return null;
        }
        memoryRedis.set(key, value);
        return 'OK';
      });

    jest.spyOn(redisConfig.redis, 'del').mockImplementation(async (key) => {
      return memoryRedis.delete(key) ? 1 : 0;
    });
  });

  afterAll(() => {
    pricingService.shutdownPricingBreakers();
  });

  describe('Auth & Zod Validation Guards', () => {
    test('returns 401 UNAUTHORIZED when unauthenticated', async () => {
      const res = await request(app).get('/api/v1/strategies');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    test('rejects invalid SMA params where shortWindow >= longWindow', async () => {
      const uid = new mongoose.Types.ObjectId();

      const res = await request(app)
        .post('/api/v1/strategies')
        .set('Cookie', makeAuthCookie(uid))
        .send({
          name: 'Broken MA',
          symbol: 'BTCUSDT',
          indicatorType: 'SMA',
          params: { shortWindow: 25, longWindow: 10 },
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.message).toMatch(/shortWindow/);
    });

    test('rejects invalid RSI params where oversold >= overbought', async () => {
      const uid = new mongoose.Types.ObjectId();

      const res = await request(app)
        .post('/api/v1/strategies')
        .set('Cookie', makeAuthCookie(uid))
        .send({
          name: 'Broken RSI',
          symbol: 'ETHUSDT',
          indicatorType: 'RSI',
          params: { period: 14, oversold: 75, overbought: 65 },
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('Strategy CRUD, Ownership & Algo Toggle', () => {
    test('creates a strategy with normalized defaults (isActive=false)', async () => {
      const uid = new mongoose.Types.ObjectId();
      jest.spyOn(Strategy, 'create').mockImplementation(async (doc) => {
        return new Strategy({ _id: new mongoose.Types.ObjectId(), ...doc });
      });

      const res = await request(app)
        .post('/api/v1/strategies')
        .set('Cookie', makeAuthCookie(uid))
        .send({
          name: 'BTC Golden Cross',
          symbol: 'btcusdt',
          indicatorType: 'sma',
          params: { shortWindow: 5, longWindow: 20, orderQuantity: '0.05' },
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.strategy.symbol).toBe('BTCUSDT');
      expect(res.body.data.strategy.indicatorType).toBe('SMA');
      expect(res.body.data.strategy.isActive).toBe(false);
      expect(res.body.data.strategy.params.orderQuantity).toBe('0.05');
      expect(res.body.data.strategy.params.interval).toBe('1d');
    });

    test('toggles Algo Bot ON/OFF and clears Redis cooldown when turned OFF', async () => {
      const uid = new mongoose.Types.ObjectId();
      const sid = new mongoose.Types.ObjectId();
      memoryRedis.set(`algo:cooldown:${sid.toString()}`, 'BUY');

      const doc = new Strategy({
        _id: sid,
        userId: uid,
        name: 'SOL RSI Bot',
        symbol: 'SOLUSDT',
        indicatorType: 'RSI',
        params: { period: 14, oversold: 30, overbought: 70, orderQuantity: '1' },
        isActive: false,
      });
      jest.spyOn(doc, 'save').mockResolvedValue(doc);
      jest.spyOn(Strategy, 'findById').mockResolvedValue(doc);

      const resOn = await request(app)
        .patch(`/api/v1/strategies/${sid}/toggle`)
        .set('Cookie', makeAuthCookie(uid))
        .send({ isActive: true });

      expect(resOn.status).toBe(200);
      expect(resOn.body.data.strategy.isActive).toBe(true);

      const resOff = await request(app)
        .patch(`/api/v1/strategies/${sid}/toggle`)
        .set('Cookie', makeAuthCookie(uid))
        .send({ isActive: false });

      expect(resOff.status).toBe(200);
      expect(resOff.body.data.strategy.isActive).toBe(false);
      expect(memoryRedis.has(`algo:cooldown:${sid.toString()}`)).toBe(false);
    });

    test('lists, updates (with merged param validation), and deletes strategies', async () => {
      const uid = new mongoose.Types.ObjectId();
      const sid = new mongoose.Types.ObjectId();

      const doc = new Strategy({
        _id: sid,
        userId: uid,
        name: 'EMA Bot',
        symbol: 'BTCUSDT',
        indicatorType: 'EMA',
        params: { shortWindow: 5, longWindow: 20, interval: '1d' },
        isActive: false,
      });

      jest.spyOn(Strategy, 'find').mockReturnValue({
        sort: jest.fn().mockResolvedValue([doc]),
      });
      jest.spyOn(Strategy, 'findById').mockResolvedValue(doc);
      jest.spyOn(doc, 'save').mockResolvedValue(doc);
      jest
        .spyOn(Strategy, 'deleteOne')
        .mockResolvedValue({ deletedCount: 1 });

      const listRes = await request(app)
        .get('/api/v1/strategies')
        .set('Cookie', makeAuthCookie(uid));
      expect(listRes.status).toBe(200);
      expect(listRes.body.data.strategies).toHaveLength(1);

      const badPatch = await request(app)
        .patch(`/api/v1/strategies/${sid}`)
        .set('Cookie', makeAuthCookie(uid))
        .send({ params: { shortWindow: 30 } });
      expect(badPatch.status).toBe(400);
      expect(badPatch.body.error.code).toBe('VALIDATION_ERROR');

      const goodPatch = await request(app)
        .patch(`/api/v1/strategies/${sid}`)
        .set('Cookie', makeAuthCookie(uid))
        .send({ name: 'EMA Fast Bot', params: { shortWindow: 8 } });
      expect(goodPatch.status).toBe(200);
      expect(goodPatch.body.data.strategy.name).toBe('EMA Fast Bot');
      expect(goodPatch.body.data.strategy.params.shortWindow).toBe(8);
      expect(goodPatch.body.data.strategy.params.longWindow).toBe(20);

      const delRes = await request(app)
        .delete(`/api/v1/strategies/${sid}`)
        .set('Cookie', makeAuthCookie(uid));
      expect(delRes.status).toBe(200);
      expect(delRes.body.data.deletedStrategyId).toBe(sid.toString());
    });

    test('blocks access with 403 FORBIDDEN when user does not own strategy', async () => {
      const ownerId = new mongoose.Types.ObjectId();
      const otherId = new mongoose.Types.ObjectId();
      const sid = new mongoose.Types.ObjectId();

      jest.spyOn(Strategy, 'findById').mockResolvedValue(
        new Strategy({
          _id: sid,
          userId: ownerId,
          name: 'Private Alpha',
          symbol: 'BTCUSDT',
          indicatorType: 'EMA',
          params: { shortWindow: 5, longWindow: 15 },
        })
      );

      const res = await request(app)
        .patch(`/api/v1/strategies/${sid}/toggle`)
        .set('Cookie', makeAuthCookie(otherId))
        .send({ isActive: true });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });
  });

  describe('Quantitative Backtesting Engine', () => {
    test('simulates winning crossover trades, computes ROI/WinRate/MaxDrawdown/Sharpe/ProfitFactor, and persists BacktestResult', async () => {
      const uid = new mongoose.Types.ObjectId();
      const sid = new mongoose.Types.ObjectId();

      jest.spyOn(Strategy, 'findById').mockResolvedValue(
        new Strategy({
          _id: sid,
          userId: uid,
          name: 'SMA Quant Test',
          symbol: 'BTCUSDT',
          indicatorType: 'SMA',
          params: { shortWindow: 2, longWindow: 4, interval: '1d' },
        })
      );

      // 30 candles: flat decline -> bullish rally -> peak exit -> profitable round-trip
      const closes = [
        100, 100, 100, 95, 90, 85, 80, 75, 70, 70,
        85, 100, 115, 130, 145, 160, 160, 130, 110, 105,
        105, 105, 105, 105, 105, 105, 105, 105, 105, 105,
      ];
      jest.spyOn(pricingService, 'getHistoricalCandles').mockResolvedValue({
        symbol: 'BTCUSDT',
        interval: '1d',
        source: 'mock',
        isSimulated: true,
        candles: makeCandleSeries(closes),
      });

      let savedPayload = null;
      jest
        .spyOn(BacktestResult, 'create')
        .mockImplementation(async (payload) => {
          savedPayload = payload;
          return new BacktestResult({
            _id: new mongoose.Types.ObjectId(),
            ...payload,
          });
        });

      const res = await request(app)
        .post(`/api/v1/strategies/${sid}/backtest`)
        .set('Cookie', makeAuthCookie(uid))
        .send({ limit: 30, initialCapital: '100000.00' });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(savedPayload).not.toBeNull();

      const { backtest, summary } = res.body.data;
      expect(typeof backtest.roi).toBe('string');
      expect(typeof backtest.winRate).toBe('string');
      expect(typeof backtest.maxDrawdown).toBe('string');
      expect(typeof backtest.sharpeRatio).toBe('string');
      expect(typeof backtest.profitFactor).toBe('string');
      expect(backtest.equityCurve).toHaveLength(30);
      expect(Number(backtest.roi)).toBeGreaterThan(0);
      expect(backtest.winRate).toBe('100');
      expect(summary.closedTradesCount).toBeGreaterThanOrEqual(1);
      expect(summary.winningTrades).toBe(summary.closedTradesCount);
    });

    test('computes maxDrawdown and profitFactor on losing/mixed trades and supports GET history', async () => {
      const uid = new mongoose.Types.ObjectId();
      const sid = new mongoose.Types.ObjectId();

      jest.spyOn(Strategy, 'findById').mockResolvedValue(
        new Strategy({
          _id: sid,
          userId: uid,
          name: 'RSI Reversal Test',
          symbol: 'ETHUSDT',
          indicatorType: 'RSI',
          params: { period: 3, oversold: 35, overbought: 65, interval: '1h' },
        })
      );

      // Pump -> drop (drawdown) -> rebound -> pump overbought
      const closes = [
        100, 100, 100, 100, 90, 80, 70, 60, 50, 45,
        55, 65, 80, 95, 110, 90, 75, 60, 55, 50,
        52, 58, 66, 75, 85, 95, 105, 115, 120, 125,
      ];
      jest.spyOn(pricingService, 'getHistoricalCandles').mockResolvedValue({
        symbol: 'ETHUSDT',
        interval: '1h',
        source: 'mock',
        isSimulated: true,
        candles: makeCandleSeries(closes, 3600),
      });

      const createdReport = new BacktestResult({
        _id: new mongoose.Types.ObjectId(),
        userId: uid,
        strategyId: sid,
        dateRange: {
          from: new Date(1700000000 * 1000),
          to: new Date((1700000000 + 29 * 3600) * 1000),
        },
        roi: toDecimal128('10'),
        winRate: toDecimal128('50'),
        maxDrawdown: toDecimal128('20'),
        sharpeRatio: toDecimal128('1.5'),
        profitFactor: toDecimal128('2'),
        equityCurve: [],
      });

      jest
        .spyOn(BacktestResult, 'create')
        .mockImplementation(async (payload) =>
          new BacktestResult({ _id: createdReport._id, ...payload })
        );

      const res = await request(app)
        .post(`/api/v1/strategies/${sid}/backtest`)
        .set('Cookie', makeAuthCookie(uid))
        .send({ interval: '1h', limit: 30, initialCapital: '100000.00' });

      expect(res.status).toBe(201);
      expect(Number(res.body.data.backtest.maxDrawdown)).toBeGreaterThan(0);

      jest.spyOn(BacktestResult, 'find').mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([createdReport]),
      });

      const histRes = await request(app)
        .get(`/api/v1/strategies/${sid}/backtests?limit=10`)
        .set('Cookie', makeAuthCookie(uid));
      expect(histRes.status).toBe(200);
      expect(histRes.body.data.backtests).toHaveLength(1);

      const allRes = await request(app)
        .get('/api/v1/backtests?limit=5')
        .set('Cookie', makeAuthCookie(uid));
      expect(allRes.status).toBe(200);
      expect(allRes.body.data.backtests).toHaveLength(1);
    });

    test('returns 400 INSUFFICIENT_CANDLE_DATA when candle count cannot warm up indicator', async () => {
      const uid = new mongoose.Types.ObjectId();
      const sid = new mongoose.Types.ObjectId();

      jest.spyOn(Strategy, 'findById').mockResolvedValue(
        new Strategy({
          _id: sid,
          userId: uid,
          name: 'Long Window SMA',
          symbol: 'TCS',
          indicatorType: 'SMA',
          params: { shortWindow: 10, longWindow: 50 },
        })
      );

      jest.spyOn(pricingService, 'getHistoricalCandles').mockResolvedValue({
        symbol: 'TCS',
        interval: '1d',
        source: 'mock',
        isSimulated: true,
        candles: makeCandleSeries(new Array(30).fill(4100)),
      });

      const res = await request(app)
        .post(`/api/v1/strategies/${sid}/backtest`)
        .set('Cookie', makeAuthCookie(uid))
        .send({ limit: 30 });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('INSUFFICIENT_CANDLE_DATA');
    });
  });

  describe('Live Algo Bot Execution (evaluateActiveStrategiesForTicks)', () => {
    test('executes MARKET order on valid RSI BUY signal and deduplicates repeats via Redis cooldown', async () => {
      const uid = new mongoose.Types.ObjectId();
      const sid = new mongoose.Types.ObjectId();

      jest.spyOn(Strategy, 'find').mockResolvedValue([
        new Strategy({
          _id: sid,
          userId: uid,
          name: 'ETH Oversold Hunter',
          symbol: 'ETHUSDT',
          indicatorType: 'RSI',
          params: {
            period: 3,
            oversold: 30,
            overbought: 70,
            interval: '1d',
            orderQuantity: '0.5',
            cooldownSeconds: 60,
          },
          isActive: true,
        }),
      ]);

      jest.spyOn(pricingService, 'getHistoricalCandles').mockResolvedValue({
        symbol: 'ETHUSDT',
        interval: '1d',
        source: 'mock',
        isSimulated: true,
        candles: makeCandleSeries([2000, 1980, 1960, 1940, 1920]),
      });

      jest.spyOn(Wallet, 'findOne').mockResolvedValue({
        balance: toDecimal128('50000.00'),
      });

      const placeTradeSpy = jest
        .spyOn(tradeService, 'placeTrade')
        .mockResolvedValue({ order: { id: 'ord1' } });

      const ticks = [{ symbol: 'ETHUSDT', price: '1900.00' }];

      const firstRun =
        await strategyService.evaluateActiveStrategiesForTicks(ticks);
      expect(firstRun).toEqual({
        evaluated: 1,
        triggered: 1,
        executed: 1,
        skipped: 0,
      });
      expect(placeTradeSpy).toHaveBeenCalledTimes(1);
      expect(placeTradeSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: uid,
          symbol: 'ETHUSDT',
          side: 'BUY',
          orderType: 'MARKET',
          quantity: '0.5',
          idempotencyKey: expect.stringMatching(/^algo-/),
        })
      );

      // Immediate second tick within cooldown must skip instead of spamming orders
      const secondRun =
        await strategyService.evaluateActiveStrategiesForTicks(ticks);
      expect(secondRun).toEqual({
        evaluated: 1,
        triggered: 1,
        executed: 0,
        skipped: 1,
      });
      expect(placeTradeSpy).toHaveBeenCalledTimes(1);
    });

    test('skips SELL execution safely when trader holds insufficient asset balance', async () => {
      const uid = new mongoose.Types.ObjectId();
      const sid = new mongoose.Types.ObjectId();

      jest.spyOn(Strategy, 'find').mockResolvedValue([
        new Strategy({
          _id: sid,
          userId: uid,
          name: 'ETH Overbought Seller',
          symbol: 'ETHUSDT',
          indicatorType: 'RSI',
          params: {
            period: 3,
            oversold: 30,
            overbought: 70,
            orderQuantity: '2',
            cooldownSeconds: 60,
          },
          isActive: true,
        }),
      ]);

      jest.spyOn(pricingService, 'getHistoricalCandles').mockResolvedValue({
        symbol: 'ETHUSDT',
        interval: '1d',
        source: 'mock',
        isSimulated: true,
        candles: makeCandleSeries([1900, 1950, 2000, 2050, 2100]),
      });

      jest.spyOn(Asset, 'findOne').mockResolvedValue(null);
      const placeTradeSpy = jest.spyOn(tradeService, 'placeTrade');

      const result = await strategyService.evaluateActiveStrategiesForTicks([
        { symbol: 'ETHUSDT', price: '2150.00' },
      ]);

      expect(result).toEqual({
        evaluated: 1,
        triggered: 1,
        executed: 0,
        skipped: 1,
      });
      expect(placeTradeSpy).not.toHaveBeenCalled();
    });
  });
});
