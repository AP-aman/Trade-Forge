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
const { app } = require('../src/app');
const redisConfig = require('../src/config/redis');
const { User, Wallet, Asset, Transaction } = require('../src/models');
const pricingService = require('../src/services/pricing.service');
const portfolioService = require('../src/services/portfolio.service');
const { AUTH_COOKIE_NAME } = require('../src/middlewares/auth.middleware');

const makeAuthCookie = (userId) => {
  const token = jwt.sign({ sub: userId.toString(), role: 'user' }, env.JWT_SECRET, {
    expiresIn: '1h',
  });
  return [`${AUTH_COOKIE_NAME}=${token}`];
};

describe('Portfolio Analytics, Ledger & Leaderboard (Phase 7)', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(() => {
    pricingService.shutdownPricingBreakers();
  });

  describe('Auth Guards', () => {
    test('returns 401 UNAUTHORIZED for protected portfolio endpoints without cookie', async () => {
      const p = await request(app).get('/api/v1/portfolio');
      const t = await request(app).get('/api/v1/transactions');
      const n = await request(app).get('/api/v1/notifications');

      expect(p.status).toBe(401);
      expect(t.status).toBe(401);
      expect(n.status).toBe(401);
    });
  });

  describe('computeRealizedPnL (Exact Decimal Math)', () => {
    test('computes weighted-average cost basis realized P&L across multiple BUYs and partial SELL', () => {
      const txs = [
        {
          symbol: 'BTCUSDT',
          side: 'BUY',
          price: '40000',
          quantity: '0.1',
          totalAmount: '4000',
          createdAt: '2026-12-01T10:00:00Z',
        },
        {
          symbol: 'BTCUSDT',
          side: 'BUY',
          price: '43000',
          quantity: '0.2',
          totalAmount: '8600',
          createdAt: '2026-12-02T10:00:00Z',
        },
        {
          symbol: 'BTCUSDT',
          side: 'SELL',
          price: '45000',
          quantity: '0.15',
          totalAmount: '6750',
          createdAt: '2026-12-03T10:00:00Z',
        },
      ];

      // Total bought = 0.3 BTC for 12600 -> weighted avg = 42000
      // Sold 0.15 BTC at 45000 -> profit = (45000 - 42000) * 0.15 = 450
      const { totalRealizedPnL, realizedBySymbol } =
        portfolioService.computeRealizedPnL(txs);

      expect(totalRealizedPnL.toFixed(2)).toBe('450.00');
      expect(realizedBySymbol.get('BTCUSDT').toFixed(2)).toBe('450.00');
    });
  });

  describe('GET /api/v1/portfolio', () => {
    test('returns accurate Net Worth, Realized & Unrealized P&L, ROI%, and allocation%', async () => {
      const uid = new mongoose.Types.ObjectId();
      const oid = new mongoose.Types.ObjectId();

      jest.spyOn(Wallet, 'findOne').mockResolvedValue(
        new Wallet({
          userId: uid,
          balance: '90000.00',
          lockedBalance: '2000.00',
          currency: 'INR',
        })
      );

      jest.spyOn(Asset, 'find').mockResolvedValue([
        new Asset({
          userId: uid,
          symbol: 'BTCUSDT',
          quantity: '0.2',
          avgBuyPrice: '45000.00',
        }),
      ]);

      jest.spyOn(Transaction, 'find').mockReturnValue({
        sort: jest.fn().mockResolvedValue([
          new Transaction({
            userId: uid,
            orderId: oid,
            symbol: 'BTCUSDT',
            side: 'BUY',
            price: '45000.00',
            quantity: '0.3',
            totalAmount: '13500.00',
            idempotencyKey: 'k-buy-1',
          }),
          new Transaction({
            userId: uid,
            orderId: oid,
            symbol: 'BTCUSDT',
            side: 'SELL',
            price: '50000.00',
            quantity: '0.1',
            totalAmount: '5000.00',
            idempotencyKey: 'k-sell-1',
          }),
        ]),
      });

      jest.spyOn(pricingService, 'getAllCachedPrices').mockResolvedValue([
        {
          symbol: 'BTCUSDT',
          name: 'Bitcoin',
          quoteCurrency: 'USDT',
          price: '50000.00',
          isSimulated: false,
        },
      ]);

      const res = await request(app)
        .get('/api/v1/portfolio')
        .set('Cookie', makeAuthCookie(uid));

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const { cash, summary, holdings } = res.body.data;
      expect(cash.availableBalance).toBe('90000.00');
      expect(cash.lockedBalance).toBe('2000.00');
      expect(cash.totalCash).toBe('92000.00');

      // Remaining 0.2 BTC bought at 45000 (9000 invested) now worth 0.2 * 50000 = 10000
      // Unrealized = +1000, Realized (0.1 * (50000 - 45000)) = +500, Total PnL = 1500
      // Net Worth = 92000 + 10000 = 102000 -> ROI = +2.00%
      expect(summary.totalInvested).toBe('9000.00');
      expect(summary.totalHoldingsValue).toBe('10000.00');
      expect(summary.totalUnrealizedPnL).toBe('1000.00');
      expect(summary.totalRealizedPnL).toBe('500.00');
      expect(summary.totalPnL).toBe('1500.00');
      expect(summary.totalNetWorth).toBe('102000.00');
      expect(summary.roiPercent).toBe('2.00');
      expect(summary.totalTrades).toBe(2);

      expect(holdings).toHaveLength(1);
      expect(holdings[0].unrealizedPnLPercent).toBe('11.11');
      expect(typeof holdings[0].allocationPercent).toBe('string');
    });
  });

  describe('GET /api/v1/transactions', () => {
    test('returns paginated filtered transactions and rejects invalid query params', async () => {
      const uid = new mongoose.Types.ObjectId();
      const oid = new mongoose.Types.ObjectId();

      const bad = await request(app)
        .get('/api/v1/transactions?limit=999')
        .set('Cookie', makeAuthCookie(uid));
      expect(bad.status).toBe(400);
      expect(bad.body.error.code).toBe('VALIDATION_ERROR');

      const txDoc = new Transaction({
        userId: uid,
        orderId: oid,
        symbol: 'BTCUSDT',
        side: 'BUY',
        price: '50000.00',
        quantity: '0.01',
        totalAmount: '500.00',
        idempotencyKey: 'tx-list-key-1',
      });

      const findSpy = jest.spyOn(Transaction, 'find').mockReturnValue({
        sort: jest.fn().mockReturnValue({
          skip: jest.fn().mockReturnValue({
            limit: jest.fn().mockResolvedValue([txDoc]),
          }),
        }),
      });
      jest.spyOn(Transaction, 'countDocuments').mockResolvedValue(1);

      const res = await request(app)
        .get('/api/v1/transactions?page=1&limit=10&symbol=btcusdt&side=buy')
        .set('Cookie', makeAuthCookie(uid));

      expect(res.status).toBe(200);
      expect(findSpy).toHaveBeenCalledWith({
        userId: uid.toString(),
        symbol: 'BTCUSDT',
        side: 'BUY',
      });
      expect(res.body.data.transactions).toHaveLength(1);
      expect(res.body.data.pagination.total).toBe(1);
    });
  });

  describe('GET /api/v1/leaderboard & GET /api/v1/notifications', () => {
    test('ranks traders by ROI% without leaking emails or passwords', async () => {
      const u1 = new mongoose.Types.ObjectId();
      const u2 = new mongoose.Types.ObjectId();

      jest.spyOn(User, 'find').mockResolvedValue([
        new User({ _id: u1, name: 'Trader One', email: 'one@secret.com', passwordHash: 'h1' }),
        new User({ _id: u2, name: 'Trader Two', email: 'two@secret.com', passwordHash: 'h2' }),
      ]);

      jest.spyOn(Wallet, 'find').mockResolvedValue([
        new Wallet({ userId: u1, balance: '95000.00', lockedBalance: '0.00', currency: 'INR' }),
        new Wallet({ userId: u2, balance: '105000.00', lockedBalance: '0.00', currency: 'INR' }),
      ]);

      jest.spyOn(Asset, 'find').mockResolvedValue([]);
      jest.spyOn(Transaction, 'find').mockResolvedValue([
        { userId: u2, totalAmount: '5000.00' },
      ]);
      jest.spyOn(pricingService, 'getAllCachedPrices').mockResolvedValue([]);

      const res = await request(app).get('/api/v1/leaderboard?limit=10');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const { leaderboard } = res.body.data;
      expect(leaderboard).toHaveLength(2);
      expect(leaderboard[0].rank).toBe(1);
      expect(leaderboard[0].name).toBe('Trader Two');
      expect(leaderboard[0].roiPercent).toBe('5.00');
      expect(leaderboard[0].totalTrades).toBe(1);
      expect(leaderboard[0].email).toBeUndefined();
      expect(leaderboard[0].passwordHash).toBeUndefined();
      expect(leaderboard[1].name).toBe('Trader One');
      expect(leaderboard[1].roiPercent).toBe('-5.00');
    });

    test('returns recent Redis notifications for authenticated trader', async () => {
      const uid = new mongoose.Types.ObjectId();
      jest.spyOn(redisConfig.redis, 'lrange').mockResolvedValue([
        JSON.stringify({
          type: 'TRADE_FILLED',
          symbol: 'BTCUSDT',
          side: 'BUY',
          totalAmount: '500',
        }),
      ]);

      const res = await request(app)
        .get('/api/v1/notifications')
        .set('Cookie', makeAuthCookie(uid));

      expect(res.status).toBe(200);
      expect(res.body.data.notifications).toHaveLength(1);
      expect(res.body.data.notifications[0].symbol).toBe('BTCUSDT');
    });
  });
});
