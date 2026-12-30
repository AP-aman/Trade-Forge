const mongoose = require('mongoose');
const {
  User,
  Wallet,
  Asset,
  Order,
  Transaction,
  Strategy,
  BacktestResult,
  toDecimal128,
} = require('../src/models');

const oid = () => new mongoose.Types.ObjectId();

describe('TradeForge Mongoose Models (Decimal128 & Day-1 Indexes)', () => {
  describe('decimal helper', () => {
    test('stores valid strings as Decimal128 and rejects JS Number', () => {
      const value = toDecimal128('100000.50');
      expect(value).toBeInstanceOf(mongoose.Types.Decimal128);
      expect(value.toString()).toBe('100000.5');
      expect(() => toDecimal128(100.5)).toThrow(TypeError);
      expect(() => toDecimal128('   ')).toThrow();
    });
  });

  describe('User', () => {
    test('normalizes email, hides passwordHash in JSON, and enforces unique index', async () => {
      const user = new User({
        name: 'Aman Puri',
        email: '  AMAN@Example.COM ',
        passwordHash: 'bcrypt_hash',
      });

      await user.validate();
      const json = user.toJSON();
      expect(json.email).toBe('aman@example.com');
      expect(json.role).toBe('user');
      expect(json.passwordHash).toBeUndefined();
      expect(json.__v).toBeUndefined();
      expect(User.schema.indexes()).toEqual(
        expect.arrayContaining([[{ email: 1 }, { unique: true }]])
      );
    });

    test('allows Google OAuth users without passwordHash while requiring passwordHash for local users', async () => {
      const googleUser = new User({
        name: 'OAuth Trader',
        email: 'oauth@example.com',
        authProvider: 'google',
        googleId: 'sub-12345',
      });
      await expect(googleUser.validate()).resolves.toBeUndefined();

      const localWithoutPassword = new User({
        name: 'Local Trader',
        email: 'local@example.com',
        authProvider: 'local',
      });
      await expect(localWithoutPassword.validate()).rejects.toThrow(
        /Password hash is required/
      );
    });
  });

  describe('Wallet', () => {
    test('uses Decimal128, rejects negative & JS Number, and indexes userId uniquely', async () => {
      const wallet = new Wallet({ userId: oid(), balance: '100000.00' });
      await wallet.validate();

      expect(wallet.get('balance', null, { getters: false })).toBeInstanceOf(
        mongoose.Types.Decimal128
      );
      expect(wallet.toJSON().balance).toBe('100000');
      expect(wallet.toJSON().lockedBalance).toBe('0');
      expect(wallet.toJSON().currency).toBe('INR');

      const negative = new Wallet({ userId: oid(), balance: '-1.00' });
      await expect(negative.validate()).rejects.toThrow(/cannot be negative/);

      const jsNumber = new Wallet({ userId: oid(), balance: 500 });
      await expect(jsNumber.validate()).rejects.toThrow(/Decimal128/);

      expect(Wallet.schema.indexes()).toEqual(
        expect.arrayContaining([[{ userId: 1 }, { unique: true }]])
      );
    });
  });

  describe('Asset', () => {
    test('uppercases symbol, enforces non-negative Decimal128, and has compound unique index', async () => {
      const asset = new Asset({
        userId: oid(),
        symbol: ' btcusdt ',
        quantity: '0.05',
        avgBuyPrice: '65000.25',
      });

      await asset.validate();
      expect(asset.toJSON().symbol).toBe('BTCUSDT');
      expect(asset.toJSON().quantity).toBe('0.05');
      expect(asset.toJSON().avgBuyPrice).toBe('65000.25');

      const negative = new Asset({
        userId: oid(),
        symbol: 'BTCUSDT',
        quantity: '-0.01',
        avgBuyPrice: '100',
      });
      await expect(negative.validate()).rejects.toThrow(/cannot be negative/);

      expect(Asset.schema.indexes()).toEqual(
        expect.arrayContaining([[{ userId: 1, symbol: 1 }, { unique: true }]])
      );
    });
  });

  describe('Order', () => {
    test('validates MARKET vs LIMIT targetPrice, positive quantity, and indexes', async () => {
      const market = new Order({
        userId: oid(),
        symbol: 'btcusdt',
        side: 'buy',
        orderType: 'market',
        quantity: '0.01',
      });
      await market.validate();
      expect(market.toJSON().status).toBe('PENDING');

      const limitMissingPrice = new Order({
        userId: oid(),
        symbol: 'BTCUSDT',
        side: 'BUY',
        orderType: 'LIMIT',
        quantity: '0.01',
      });
      await expect(limitMissingPrice.validate()).rejects.toThrow(/targetPrice/);

      const zeroQty = new Order({
        userId: oid(),
        symbol: 'BTCUSDT',
        side: 'BUY',
        orderType: 'MARKET',
        quantity: '0',
      });
      await expect(zeroQty.validate()).rejects.toThrow(/greater than 0/);

      expect(Order.schema.indexes()).toEqual(
        expect.arrayContaining([
          [{ symbol: 1, status: 1 }, {}],
          [{ userId: 1, createdAt: -1 }, {}],
        ])
      );
    });
  });

  describe('Transaction', () => {
    test('enforces Decimal128 ledger fields, unique idempotencyKey index, and immutability', async () => {
      const tx = new Transaction({
        userId: oid(),
        orderId: oid(),
        symbol: 'BTCUSDT',
        side: 'BUY',
        price: '65000.50',
        quantity: '0.02',
        totalAmount: '1300.01',
        idempotencyKey: '550e8400-e29b-41d4-a716-446655440000',
      });

      await tx.validate();
      expect(tx.get('totalAmount', null, { getters: false })).toBeInstanceOf(
        mongoose.Types.Decimal128
      );
      expect(tx.toJSON().totalAmount).toBe('1300.01');

      expect(Transaction.schema.indexes()).toEqual(
        expect.arrayContaining([
          [{ userId: 1, createdAt: -1 }, {}],
          [{ idempotencyKey: 1 }, { unique: true }],
        ])
      );

      await expect(
        Transaction.updateOne({ _id: tx._id }, { symbol: 'ETHUSDT' })
      ).rejects.toThrow(/immutable/);

      await expect(Transaction.deleteOne({ _id: tx._id })).rejects.toThrow(
        /immutable/
      );
    });
  });

  describe('Strategy', () => {
    test('supports nested JSON indicator params and rejects non-object params', async () => {
      const strategy = new Strategy({
        userId: oid(),
        name: 'Golden Cross',
        indicatorType: 'sma',
        symbol: 'btcusdt',
        params: { shortPeriod: 10, longPeriod: 50 },
      });

      await strategy.validate();
      expect(strategy.toJSON().indicatorType).toBe('SMA');
      expect(strategy.toJSON().isActive).toBe(false);

      const bad = new Strategy({
        userId: oid(),
        name: 'Invalid',
        indicatorType: 'RSI',
        symbol: 'BTCUSDT',
        params: [14, 30, 70],
      });
      await expect(bad.validate()).rejects.toThrow(/JSON object/);

      expect(Strategy.schema.indexes()).toEqual(
        expect.arrayContaining([[{ userId: 1, isActive: 1 }, {}]])
      );
    });
  });

  describe('BacktestResult', () => {
    test('stores Decimal128 metrics and equity curve, and rejects invalid date ranges', async () => {
      const result = new BacktestResult({
        userId: oid(),
        strategyId: oid(),
        dateRange: {
          from: new Date('2026-01-01'),
          to: new Date('2026-06-01'),
        },
        roi: '18.45',
        winRate: '62.5',
        maxDrawdown: '-7.2',
        sharpeRatio: '1.85',
        profitFactor: '2.1',
        equityCurve: [
          { timestamp: new Date('2026-01-01'), equity: '100000' },
          { timestamp: new Date('2026-06-01'), equity: '118450' },
        ],
      });

      await result.validate();
      expect(result.get('roi', null, { getters: false })).toBeInstanceOf(
        mongoose.Types.Decimal128
      );
      expect(result.toJSON().equityCurve[1].equity).toBe('118450');

      const badRange = new BacktestResult({
        userId: oid(),
        strategyId: oid(),
        dateRange: {
          from: new Date('2026-06-01'),
          to: new Date('2026-01-01'),
        },
        roi: '0',
        winRate: '0',
        maxDrawdown: '0',
        sharpeRatio: '0',
      });
      await expect(badRange.validate()).rejects.toThrow(/later than/);

      expect(BacktestResult.schema.indexes()).toEqual(
        expect.arrayContaining([[{ userId: 1, createdAt: -1 }, {}]])
      );
    });
  });
});
