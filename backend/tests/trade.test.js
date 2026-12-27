process.env.NODE_ENV = 'test';
process.env.PORT = '5000';
process.env.LOG_LEVEL = 'silent';
process.env.MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/tradeforge_test';
process.env.REDIS_URL = process.env.REDIS_URL || 'redis://127.0.0.1:6379';
process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'test_jwt_secret_key_for_jest_suite_32chars';

const express = require('express');
const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const env = require('../src/config/env');
const { app } = require('../src/app');
const redisConfig = require('../src/config/redis');
const { Wallet, Asset, Order, Transaction } = require('../src/models');
const pricingService = require('../src/services/pricing.service');
const { AUTH_COOKIE_NAME } = require('../src/middlewares/auth.middleware');
const { createTradeRateLimiter } = require('../src/middlewares/rateLimit.middleware');

const makeAuthCookie = (userId) => {
  const token = jwt.sign({ sub: userId.toString(), role: 'user' }, env.JWT_SECRET, {
    expiresIn: '1h',
  });
  return [`${AUTH_COOKIE_NAME}=${token}`];
};

describe('Trade Execution Engine & Order APIs (Phase 5)', () => {
  const memoryRedis = new Map();
  let mockSession;

  beforeEach(() => {
    memoryRedis.clear();
    jest.restoreAllMocks();

    mockSession = {
      withTransaction: jest.fn(async (fn) => fn()),
      endSession: jest.fn(async () => {}),
    };

    jest.spyOn(mongoose, 'startSession').mockResolvedValue(mockSession);

    jest.spyOn(redisConfig.redis, 'get').mockImplementation(async (key) => {
      return memoryRedis.has(key) ? memoryRedis.get(key) : null;
    });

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

  describe('Auth & Idempotency Guards', () => {
    test('returns 401 UNAUTHORIZED when trading without JWT cookie', async () => {
      const res = await request(app).post('/api/v1/trade').send({
        symbol: 'BTCUSDT',
        side: 'BUY',
        orderType: 'MARKET',
        quantity: '0.01',
      });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    test('returns 400 IDEMPOTENCY_KEY_REQUIRED when Idempotency-Key header is missing', async () => {
      const uid = new mongoose.Types.ObjectId();
      const res = await request(app)
        .post('/api/v1/trade')
        .set('Cookie', makeAuthCookie(uid))
        .send({
          symbol: 'BTCUSDT',
          side: 'BUY',
          orderType: 'MARKET',
          quantity: '0.01',
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('IDEMPOTENCY_KEY_REQUIRED');
    });

    test('returns 409 IDEMPOTENCY_IN_PROGRESS when same key is currently locked', async () => {
      const uid = new mongoose.Types.ObjectId();
      const key = '550e8400-e29b-41d4-a716-446655440001';
      memoryRedis.set(
        `idempotency:${uid.toString()}:${key}`,
        JSON.stringify({ state: 'IN_PROGRESS' })
      );

      const res = await request(app)
        .post('/api/v1/trade')
        .set('Cookie', makeAuthCookie(uid))
        .set('Idempotency-Key', key)
        .send({
          symbol: 'BTCUSDT',
          side: 'BUY',
          orderType: 'MARKET',
          quantity: '0.01',
        });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('IDEMPOTENCY_IN_PROGRESS');
    });
  });

  describe('Zero Client Trust & Validation', () => {
    test('rejects invalid quantity, MARKET with targetPrice, and LIMIT without targetPrice', async () => {
      const uid = new mongoose.Types.ObjectId();
      const cookie = makeAuthCookie(uid);

      const zeroQty = await request(app)
        .post('/api/v1/trade')
        .set('Cookie', cookie)
        .set('Idempotency-Key', 'key-zero-qty-001')
        .send({ symbol: 'BTCUSDT', side: 'BUY', orderType: 'MARKET', quantity: '0' });
      expect(zeroQty.status).toBe(400);
      expect(zeroQty.body.error.code).toBe('VALIDATION_ERROR');

      const marketTarget = await request(app)
        .post('/api/v1/trade')
        .set('Cookie', cookie)
        .set('Idempotency-Key', 'key-mkt-target-002')
        .send({
          symbol: 'BTCUSDT',
          side: 'BUY',
          orderType: 'MARKET',
          quantity: '0.01',
          targetPrice: '100',
        });
      expect(marketTarget.status).toBe(400);
      expect(marketTarget.body.error.code).toBe('VALIDATION_ERROR');

      const limitNoTarget = await request(app)
        .post('/api/v1/trade')
        .set('Cookie', cookie)
        .set('Idempotency-Key', 'key-lim-notarget-003')
        .send({ symbol: 'BTCUSDT', side: 'BUY', orderType: 'LIMIT', quantity: '0.01' });
      expect(limitNoTarget.status).toBe(400);
      expect(limitNoTarget.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('ACID MARKET BUY & SELL + Idempotent Replay', () => {
    test('executes MARKET BUY using authoritative Redis price (ignores spoofed price) and replays on retry', async () => {
      const uid = new mongoose.Types.ObjectId();
      const cookie = makeAuthCookie(uid);
      const idempKey = '550e8400-e29b-41d4-a716-446655440010';

      jest.spyOn(pricingService, 'getCachedPrice').mockResolvedValue({
        symbol: 'BTCUSDT',
        price: '50000.00',
        isSimulated: false,
        source: 'binance',
      });

      const walletSpy = jest
        .spyOn(Wallet, 'findOneAndUpdate')
        .mockResolvedValue(
          new Wallet({
            userId: uid,
            balance: '99500.00',
            lockedBalance: '0.00',
            currency: 'INR',
          })
        );

      jest.spyOn(Asset, 'findOne').mockReturnValue({
        session: jest.fn().mockResolvedValue(null),
      });

      jest.spyOn(Asset, 'create').mockImplementation(async ([payload]) => [
        new Asset(payload),
      ]);
      jest.spyOn(Order, 'create').mockImplementation(async ([payload]) => [
        new Order(payload),
      ]);
      jest.spyOn(Transaction, 'create').mockImplementation(async ([payload]) => [
        new Transaction(payload),
      ]);

      // Client tries spoofing price: "0.01", which must be ignored
      const first = await request(app)
        .post('/api/v1/trade')
        .set('Cookie', cookie)
        .set('Idempotency-Key', idempKey)
        .send({
          symbol: 'btcusdt',
          side: 'buy',
          orderType: 'market',
          quantity: '0.01',
          price: '0.01',
        });

      expect(first.status).toBe(201);
      expect(first.body.success).toBe(true);
      expect(first.body.data.order.status).toBe('FILLED');
      expect(first.body.data.order.filledPrice).toBe('50000');
      expect(first.body.data.transaction.totalAmount).toBe('500');
      expect(first.body.data.wallet.balance).toBe('99500');
      expect(first.body.data.asset.avgBuyPrice).toBe('50000');
      expect(mockSession.withTransaction).toHaveBeenCalledTimes(1);
      expect(mockSession.endSession).toHaveBeenCalledTimes(1);

      // Retry with the exact same Idempotency-Key must NOT debit Wallet again
      const retry = await request(app)
        .post('/api/v1/trade')
        .set('Cookie', cookie)
        .set('Idempotency-Key', idempKey)
        .send({
          symbol: 'btcusdt',
          side: 'buy',
          orderType: 'market',
          quantity: '0.01',
        });

      expect(retry.status).toBe(201);
      expect(retry.headers['x-idempotent-replay']).toBe('true');
      expect(retry.body).toEqual(first.body);
      expect(walletSpy).toHaveBeenCalledTimes(1);
    });

    test('returns 400 INSUFFICIENT_FUNDS when conditional wallet debit finds balance too low', async () => {
      const uid = new mongoose.Types.ObjectId();
      const cookie = makeAuthCookie(uid);

      jest.spyOn(pricingService, 'getCachedPrice').mockResolvedValue({
        symbol: 'BTCUSDT',
        price: '50000.00',
        isSimulated: false,
        source: 'binance',
      });

      jest.spyOn(Wallet, 'findOneAndUpdate').mockResolvedValue(null);
      const orderCreateSpy = jest.spyOn(Order, 'create');

      const res = await request(app)
        .post('/api/v1/trade')
        .set('Cookie', cookie)
        .set('Idempotency-Key', 'key-insufficient-funds-1')
        .send({
          symbol: 'BTCUSDT',
          side: 'BUY',
          orderType: 'MARKET',
          quantity: '10',
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('INSUFFICIENT_FUNDS');
      expect(orderCreateSpy).not.toHaveBeenCalled();
      expect(mockSession.endSession).toHaveBeenCalledTimes(1);
    });

    test('executes MARKET SELL and blocks insufficient holdings', async () => {
      const uid = new mongoose.Types.ObjectId();
      const cookie = makeAuthCookie(uid);

      jest.spyOn(pricingService, 'getCachedPrice').mockResolvedValue({
        symbol: 'ETHUSDT',
        price: '2000.00',
        isSimulated: false,
        source: 'binance',
      });

      jest
        .spyOn(Asset, 'findOneAndUpdate')
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(
          new Asset({
            userId: uid,
            symbol: 'ETHUSDT',
            quantity: '0.5',
            avgBuyPrice: '1800',
          })
        );

      jest.spyOn(Wallet, 'findOneAndUpdate').mockResolvedValue(
        new Wallet({
          userId: uid,
          balance: '101000.00',
          lockedBalance: '0.00',
          currency: 'INR',
        })
      );
      jest.spyOn(Order, 'create').mockImplementation(async ([p]) => [new Order(p)]);
      jest
        .spyOn(Transaction, 'create')
        .mockImplementation(async ([p]) => [new Transaction(p)]);

      const failSell = await request(app)
        .post('/api/v1/trade')
        .set('Cookie', cookie)
        .set('Idempotency-Key', 'key-sell-short-001')
        .send({
          symbol: 'ETHUSDT',
          side: 'SELL',
          orderType: 'MARKET',
          quantity: '0.5',
        });

      expect(failSell.status).toBe(400);
      expect(failSell.body.error.code).toBe('INSUFFICIENT_HOLDINGS');

      const okSell = await request(app)
        .post('/api/v1/trade')
        .set('Cookie', cookie)
        .set('Idempotency-Key', 'key-sell-ok-002')
        .send({
          symbol: 'ETHUSDT',
          side: 'SELL',
          orderType: 'MARKET',
          quantity: '0.5',
        });

      expect(okSell.status).toBe(201);
      expect(okSell.body.data.order.side).toBe('SELL');
      expect(okSell.body.data.transaction.totalAmount).toBe('1000');
      expect(okSell.body.data.wallet.balance).toBe('101000');
    });
  });

  describe('LIMIT Order Locking, Listing & Cancel Refund', () => {
    test('queues LIMIT BUY in lockedBalance, lists orders, and refunds on DELETE /orders/:id', async () => {
      const uid = new mongoose.Types.ObjectId();
      const oid = new mongoose.Types.ObjectId();
      const cookie = makeAuthCookie(uid);

      jest.spyOn(Wallet, 'findOneAndUpdate').mockResolvedValueOnce(
        new Wallet({
          userId: uid,
          balance: '99750.00',
          lockedBalance: '250.00',
          currency: 'INR',
        })
      );

      jest.spyOn(Order, 'create').mockImplementation(async ([p]) => [
        new Order({ _id: oid, ...p }),
      ]);

      const createRes = await request(app)
        .post('/api/v1/trade')
        .set('Cookie', cookie)
        .set('Idempotency-Key', 'key-limit-buy-001')
        .send({
          symbol: 'ETHUSDT',
          side: 'BUY',
          orderType: 'LIMIT',
          quantity: '0.1',
          targetPrice: '2500.00',
        });

      expect(createRes.status).toBe(201);
      expect(createRes.body.data.order.status).toBe('OPEN');
      expect(createRes.body.data.transaction).toBeNull();
      expect(createRes.body.data.wallet.lockedBalance).toBe('250');

      const openOrderDoc = new Order({
        _id: oid,
        userId: uid,
        symbol: 'ETHUSDT',
        side: 'BUY',
        orderType: 'LIMIT',
        targetPrice: '2500.00',
        quantity: '0.1',
        status: 'OPEN',
      });

      jest.spyOn(Order, 'find').mockReturnValue({
        sort: jest.fn().mockReturnValue({
          skip: jest.fn().mockReturnValue({
            limit: jest.fn().mockResolvedValue([openOrderDoc]),
          }),
        }),
      });
      jest.spyOn(Order, 'countDocuments').mockResolvedValue(1);

      const listRes = await request(app)
        .get('/api/v1/orders?status=OPEN&page=1&limit=10')
        .set('Cookie', cookie);

      expect(listRes.status).toBe(200);
      expect(listRes.body.data.orders).toHaveLength(1);
      expect(listRes.body.data.pagination.total).toBe(1);

      jest.spyOn(Order, 'findOne').mockReturnValue({
        session: jest.fn().mockResolvedValue(openOrderDoc),
      });
      jest.spyOn(Order, 'findOneAndUpdate').mockResolvedValue(
        new Order({
          _id: oid,
          userId: uid,
          symbol: 'ETHUSDT',
          side: 'BUY',
          orderType: 'LIMIT',
          targetPrice: '2500.00',
          quantity: '0.1',
          status: 'CANCELLED',
        })
      );
      jest.spyOn(Wallet, 'findOneAndUpdate').mockResolvedValueOnce(
        new Wallet({
          userId: uid,
          balance: '100000.00',
          lockedBalance: '0.00',
          currency: 'INR',
        })
      );

      const cancelRes = await request(app)
        .delete(`/api/v1/orders/${oid.toString()}`)
        .set('Cookie', cookie);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.data.order.status).toBe('CANCELLED');
      expect(cancelRes.body.data.wallet.balance).toBe('100000');
      expect(cancelRes.body.data.wallet.lockedBalance).toBe('0');
    });
  });

  describe('Rate Limiter (429)', () => {
    test('blocks requests exceeding max 10 trades/min with standardized 429 error', async () => {
      const miniApp = express();
      const uid = new mongoose.Types.ObjectId().toString();
      miniApp.use((req, res, next) => {
        req.user = { userId: uid };
        next();
      });
      miniApp.post(
        '/trade',
        createTradeRateLimiter({ windowMs: 60_000, limit: 10 }),
        (req, res) => res.status(200).json({ success: true })
      );

      for (let i = 0; i < 10; i += 1) {
        const ok = await request(miniApp).post('/trade');
        expect(ok.status).toBe(200);
      }

      const blocked = await request(miniApp).post('/trade');
      expect(blocked.status).toBe(429);
      expect(blocked.body).toEqual({
        success: false,
        data: null,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many trade requests. Maximum 10 trades per minute allowed.',
        },
      });
    });
  });
});
