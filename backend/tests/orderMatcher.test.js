process.env.NODE_ENV = 'test';
process.env.PORT = '5000';
process.env.LOG_LEVEL = 'silent';
process.env.MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/tradeforge_test';
process.env.REDIS_URL = process.env.REDIS_URL || 'redis://127.0.0.1:6379';
process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'test_jwt_secret_key_for_jest_suite_32chars';

const mongoose = require('mongoose');

const redisConfig = require('../src/config/redis');
const { Wallet, Asset, Order, Transaction } = require('../src/models');
const orderMatcher = require('../src/services/orderMatcher.service');
const pricingService = require('../src/services/pricing.service');
const tradeService = require('../src/services/trade.service');
const postTradeWorker = require('../src/workers/postTrade.worker');

describe('Order Matcher & BullMQ Post-Trade Worker (Phase 6)', () => {
  let mockSession;

  beforeEach(() => {
    jest.restoreAllMocks();
    mockSession = {
      withTransaction: jest.fn(async (fn) => fn()),
      endSession: jest.fn(async () => {}),
    };
    jest.spyOn(mongoose, 'startSession').mockResolvedValue(mockSession);
  });

  afterAll(async () => {
    await postTradeWorker.closePostTradeWorker();
    pricingService.shutdownPricingBreakers();
  });

  describe('shouldTriggerOrder()', () => {
    const baseOrder = (overrides) => ({
      status: 'OPEN',
      orderType: 'LIMIT',
      side: 'BUY',
      targetPrice: '2500.00',
      ...overrides,
    });

    test('evaluates LIMIT, STOP_LOSS, and TAKE_PROFIT trigger rules accurately', () => {
      // LIMIT BUY triggers <= target
      expect(orderMatcher.shouldTriggerOrder(baseOrder(), '2500.00')).toBe(true);
      expect(orderMatcher.shouldTriggerOrder(baseOrder(), '2480.00')).toBe(true);
      expect(orderMatcher.shouldTriggerOrder(baseOrder(), '2500.01')).toBe(false);

      // LIMIT SELL triggers >= target
      const limSell = baseOrder({ side: 'SELL', targetPrice: '2600.00' });
      expect(orderMatcher.shouldTriggerOrder(limSell, '2600.00')).toBe(true);
      expect(orderMatcher.shouldTriggerOrder(limSell, '2650.00')).toBe(true);
      expect(orderMatcher.shouldTriggerOrder(limSell, '2599.99')).toBe(false);

      // STOP_LOSS SELL triggers <= target
      const slSell = baseOrder({
        orderType: 'STOP_LOSS',
        side: 'SELL',
        targetPrice: '45000.00',
      });
      expect(orderMatcher.shouldTriggerOrder(slSell, '45000.00')).toBe(true);
      expect(orderMatcher.shouldTriggerOrder(slSell, '44800.00')).toBe(true);
      expect(orderMatcher.shouldTriggerOrder(slSell, '45001.00')).toBe(false);

      // STOP_LOSS BUY triggers >= target
      const slBuy = baseOrder({
        orderType: 'STOP_LOSS',
        side: 'BUY',
        targetPrice: '50000.00',
      });
      expect(orderMatcher.shouldTriggerOrder(slBuy, '50000.00')).toBe(true);
      expect(orderMatcher.shouldTriggerOrder(slBuy, '50100.00')).toBe(true);
      expect(orderMatcher.shouldTriggerOrder(slBuy, '49999.99')).toBe(false);

      // TAKE_PROFIT SELL triggers >= target
      const tpSell = baseOrder({
        orderType: 'TAKE_PROFIT',
        side: 'SELL',
        targetPrice: '55000.00',
      });
      expect(orderMatcher.shouldTriggerOrder(tpSell, '55200.00')).toBe(true);

      // Non-OPEN orders never trigger
      expect(
        orderMatcher.shouldTriggerOrder(baseOrder({ status: 'FILLED' }), '2400.00')
      ).toBe(false);
    });
  });

  describe('ACID Execution, Surplus Refund & Rejection', () => {
    test('fills LIMIT BUY at better live price, refunds surplus from lockedBalance, and records ledger', async () => {
      const uid = new mongoose.Types.ObjectId();
      const oid = new mongoose.Types.ObjectId();
      const openOrder = new Order({
        _id: oid,
        userId: uid,
        symbol: 'ETHUSDT',
        side: 'BUY',
        orderType: 'LIMIT',
        targetPrice: '2500.00',
        quantity: '0.1',
        status: 'OPEN',
      });

      jest.spyOn(Order, 'findOneAndUpdate').mockResolvedValue(
        new Order({
          _id: oid,
          userId: uid,
          symbol: 'ETHUSDT',
          side: 'BUY',
          orderType: 'LIMIT',
          targetPrice: '2500.00',
          filledPrice: '2480.00',
          quantity: '0.1',
          status: 'FILLED',
          filledAt: new Date(),
        })
      );

      const walletSpy = jest
        .spyOn(Wallet, 'findOneAndUpdate')
        .mockResolvedValue(
          new Wallet({
            userId: uid,
            balance: '99752.00',
            lockedBalance: '0.00',
            currency: 'INR',
          })
        );

      jest.spyOn(Asset, 'findOne').mockReturnValue({
        session: jest.fn().mockResolvedValue(null),
      });
      jest.spyOn(Asset, 'create').mockImplementation(async ([p]) => [new Asset(p)]);
      const txSpy = jest
        .spyOn(Transaction, 'create')
        .mockImplementation(async ([p]) => [new Transaction(p)]);

      const outcome = await orderMatcher.executeTriggeredOrder(openOrder, '2480.00');

      expect(outcome).toEqual({ status: 'FILLED', orderId: oid.toString() });
      expect(mockSession.withTransaction).toHaveBeenCalledTimes(1);

      // Verify lockedBalance (-250) and surplus refund (+2) in Wallet update
      const updatePayload = walletSpy.mock.calls[0][1].$inc;
      expect(updatePayload.lockedBalance.toString()).toBe('-250');
      expect(updatePayload.balance.toString()).toBe('2');

      expect(txSpy).toHaveBeenCalledTimes(1);
      const txInput = txSpy.mock.calls[0][0][0];
      expect(txInput.totalAmount).toBe('248');
      expect(txInput.idempotencyKey).toBe(`matcher:${oid.toString()}`);
    });

    test('marks triggered SELL order REJECTED when holdings are insufficient', async () => {
      const uid = new mongoose.Types.ObjectId();
      const oid = new mongoose.Types.ObjectId();
      const slOrder = new Order({
        _id: oid,
        userId: uid,
        symbol: 'BTCUSDT',
        side: 'SELL',
        orderType: 'STOP_LOSS',
        targetPrice: '45000.00',
        quantity: '0.5',
        status: 'OPEN',
      });

      const orderUpdateSpy = jest
        .spyOn(Order, 'findOneAndUpdate')
        .mockResolvedValueOnce(
          new Order({
            _id: oid,
            userId: uid,
            symbol: 'BTCUSDT',
            side: 'SELL',
            orderType: 'STOP_LOSS',
            targetPrice: '45000.00',
            filledPrice: '44900.00',
            quantity: '0.5',
            status: 'FILLED',
            filledAt: new Date(),
          })
        )
        .mockResolvedValueOnce(
          new Order({
            _id: oid,
            userId: uid,
            symbol: 'BTCUSDT',
            side: 'SELL',
            orderType: 'STOP_LOSS',
            targetPrice: '45000.00',
            quantity: '0.5',
            status: 'REJECTED',
            rejectionReason: 'Insufficient asset holdings to execute sell order.',
          })
        );

      jest.spyOn(Asset, 'findOneAndUpdate').mockResolvedValue(null);

      const outcome = await orderMatcher.executeTriggeredOrder(slOrder, '44900.00');

      expect(outcome.status).toBe('REJECTED');
      expect(orderUpdateSpy).toHaveBeenCalledTimes(2);
      expect(orderUpdateSpy.mock.calls[1][1].$set.status).toBe('REJECTED');
    });

    test('matchOpenOrdersForTick skips non-triggered orders and processes matching ones', async () => {
      const uid = new mongoose.Types.ObjectId();
      const triggered = new Order({
        userId: uid,
        symbol: 'ETHUSDT',
        side: 'BUY',
        orderType: 'LIMIT',
        targetPrice: '2500.00',
        quantity: '0.1',
        status: 'OPEN',
      });
      const untriggered = new Order({
        userId: uid,
        symbol: 'ETHUSDT',
        side: 'BUY',
        orderType: 'LIMIT',
        targetPrice: '2000.00',
        quantity: '0.1',
        status: 'OPEN',
      });

      jest.spyOn(Order, 'find').mockResolvedValue([triggered, untriggered]);
      jest.spyOn(Order, 'findOneAndUpdate').mockResolvedValue(
        new Order({
          ...triggered.toObject(),
          status: 'FILLED',
          filledPrice: '2490.00',
          filledAt: new Date(),
        })
      );
      jest.spyOn(Wallet, 'findOneAndUpdate').mockResolvedValue(
        new Wallet({
          userId: uid,
          balance: '99751.00',
          lockedBalance: '0.00',
          currency: 'INR',
        })
      );
      jest.spyOn(Asset, 'findOne').mockReturnValue({
        session: jest.fn().mockResolvedValue(null),
      });
      jest.spyOn(Asset, 'create').mockImplementation(async ([p]) => [new Asset(p)]);
      jest
        .spyOn(Transaction, 'create')
        .mockImplementation(async ([p]) => [new Transaction(p)]);

      const summary = await orderMatcher.matchOpenOrdersForTick({
        symbol: 'ETHUSDT',
        price: '2490.00',
      });

      expect(summary).toEqual({
        symbol: 'ETHUSDT',
        filledCount: 1,
        rejectedCount: 0,
      });
    });
  });

  describe('BullMQ Post-Trade Producer-Consumer', () => {
    test('processPostTradeJob updates Redis trader stats and stores user notification', async () => {
      const hashStore = new Map();
      const listStore = [];

      jest.spyOn(redisConfig.redis, 'hget').mockImplementation(async (key, field) => {
        return hashStore.get(`${key}:${field}`) || null;
      });
      jest.spyOn(redisConfig.redis, 'hincrby').mockImplementation(async (key, field, n) => {
        const cur = Number(hashStore.get(`${key}:${field}`) || 0) + n;
        hashStore.set(`${key}:${field}`, String(cur));
        return cur;
      });
      jest.spyOn(redisConfig.redis, 'hset').mockImplementation(async (key, obj) => {
        Object.entries(obj).forEach(([k, v]) => hashStore.set(`${key}:${k}`, v));
        return 1;
      });
      jest.spyOn(redisConfig.redis, 'lpush').mockImplementation(async (key, val) => {
        listStore.unshift(JSON.parse(val));
        return listStore.length;
      });
      jest.spyOn(redisConfig.redis, 'ltrim').mockResolvedValue('OK');
      jest.spyOn(redisConfig.redis, 'expire').mockResolvedValue(1);

      const uid = new mongoose.Types.ObjectId().toString();
      const oid = new mongoose.Types.ObjectId().toString();

      await postTradeWorker.processPostTradeJob({
        id: 'job-1',
        data: {
          orderId: oid,
          userId: uid,
          symbol: 'BTCUSDT',
          side: 'BUY',
          orderType: 'MARKET',
          price: '50000.00',
          quantity: '0.01',
          totalAmount: '500',
          filledAt: '2026-12-29T00:00:00.000Z',
        },
      });

      const res2 = await postTradeWorker.processPostTradeJob({
        id: 'job-2',
        data: {
          orderId: oid,
          userId: uid,
          symbol: 'ETHUSDT',
          side: 'SELL',
          orderType: 'LIMIT',
          price: '2500.00',
          quantity: '0.1',
          totalAmount: '250.25',
          filledAt: '2026-12-29T00:01:00.000Z',
        },
      });

      expect(hashStore.get(`stats:trader:${uid}:tradeCount`)).toBe('2');
      expect(res2.totalVolume).toBe('750.25');
      expect(listStore).toHaveLength(2);
      expect(listStore[0].symbol).toBe('ETHUSDT');
      expect(listStore[0].type).toBe('TRADE_FILLED');
    });

    test('MARKET placeTrade enqueues a tradeCompleted BullMQ job after transaction commits', async () => {
      const uid = new mongoose.Types.ObjectId();
      const addSpy = jest.fn().mockResolvedValue({ id: 'bull-123' });
      await postTradeWorker.startPostTradeWorker({
        queueOverride: { add: addSpy, close: jest.fn().mockResolvedValue() },
        workerOverride: { close: jest.fn().mockResolvedValue() },
      });

      jest.spyOn(pricingService, 'getCachedPrice').mockResolvedValue({
        symbol: 'BTCUSDT',
        price: '50000.00',
        isSimulated: false,
        source: 'binance',
      });
      jest.spyOn(Wallet, 'findOneAndUpdate').mockResolvedValue(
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
      jest.spyOn(Asset, 'create').mockImplementation(async ([p]) => [new Asset(p)]);
      jest.spyOn(Order, 'create').mockImplementation(async ([p]) => [new Order(p)]);
      jest
        .spyOn(Transaction, 'create')
        .mockImplementation(async ([p]) => [new Transaction(p)]);

      await tradeService.placeTrade({
        userId: uid,
        symbol: 'BTCUSDT',
        side: 'BUY',
        orderType: 'MARKET',
        quantity: '0.01',
        idempotencyKey: 'bullmq-enqueue-test-1',
      });

      expect(addSpy).toHaveBeenCalledTimes(1);
      expect(addSpy.mock.calls[0][0]).toBe('tradeCompleted');
      expect(addSpy.mock.calls[0][1].totalAmount).toBe('500');
    });
  });
});
