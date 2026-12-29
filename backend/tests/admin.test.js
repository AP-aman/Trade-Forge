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
const {
  User,
  Wallet,
  Asset,
  Order,
  Transaction,
  Strategy,
} = require('../src/models');
const pricingService = require('../src/services/pricing.service');
const { AUTH_COOKIE_NAME } = require('../src/middlewares/auth.middleware');

const makeAuthCookie = (userId, role = 'user') => {
  const token = jwt.sign({ sub: userId.toString(), role }, env.JWT_SECRET, {
    expiresIn: '1h',
  });
  return [`${AUTH_COOKIE_NAME}=${token}`];
};

describe('RBAC & Admin Governance (/api/v1/admin)', () => {
  let mockSession;

  beforeEach(() => {
    jest.restoreAllMocks();
    mockSession = {
      withTransaction: jest.fn(async (fn) => fn()),
      endSession: jest.fn(async () => {}),
    };
    jest.spyOn(mongoose, 'startSession').mockResolvedValue(mockSession);
  });

  afterAll(() => {
    pricingService.shutdownPricingBreakers();
  });

  describe('Privilege Escalation & RBAC Guards', () => {
    test('ignores role field during public /auth/register so users cannot self-promote', async () => {
      const uid = new mongoose.Types.ObjectId();
      jest.spyOn(User, 'findOne').mockResolvedValue(null);
      jest.spyOn(User, 'create').mockImplementation(async ([payload]) => {
        expect(payload.role).toBeUndefined();
        return [
          new User({
            _id: uid,
            name: payload.name,
            email: payload.email,
            passwordHash: payload.passwordHash,
          }),
        ];
      });
      jest.spyOn(Wallet, 'create').mockImplementation(async ([payload]) => [
        new Wallet(payload),
      ]);

      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Sneaky User',
          email: 'sneaky@example.com',
          password: 'StrongPassword123',
          role: 'admin',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.user.role).toBe('user');
    });

    test('returns 401 UNAUTHORIZED when unauthenticated', async () => {
      const res = await request(app).get('/api/v1/admin/stats');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    test('returns 403 FORBIDDEN when normal trader hits admin route', async () => {
      const uid = new mongoose.Types.ObjectId();
      jest.spyOn(User, 'findById').mockReturnValue({
        select: jest.fn().mockResolvedValue({ _id: uid, role: 'user' }),
      });

      const res = await request(app)
        .get('/api/v1/admin/stats')
        .set('Cookie', makeAuthCookie(uid, 'user'));

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });

    test('blocks stale JWT claiming admin if live MongoDB role is user (403 FORBIDDEN)', async () => {
      const uid = new mongoose.Types.ObjectId();
      jest.spyOn(User, 'findById').mockReturnValue({
        select: jest.fn().mockResolvedValue({ _id: uid, role: 'user' }),
      });

      const res = await request(app)
        .get('/api/v1/admin/users')
        .set('Cookie', makeAuthCookie(uid, 'admin'));

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });
  });

  describe('Admin Endpoints (Authorized)', () => {
    const adminId = new mongoose.Types.ObjectId();

    const mockAdminAuth = () => {
      jest.spyOn(User, 'findById').mockImplementation((id) => {
        if (String(id) === String(adminId)) {
          return {
            select: jest.fn().mockResolvedValue({ _id: adminId, role: 'admin' }),
          };
        }
        return Promise.resolve(null);
      });
    };

    test('GET /api/v1/admin/users returns paginated users with wallets and hides passwordHash', async () => {
      mockAdminAuth();
      const traderId = new mongoose.Types.ObjectId();
      const traderDoc = new User({
        _id: traderId,
        name: 'Aman Trader',
        email: 'aman@example.com',
        passwordHash: 'secret_hash',
        role: 'user',
      });
      const traderWallet = new Wallet({
        userId: traderId,
        balance: '95000.00',
        lockedBalance: '500.00',
        currency: 'INR',
      });

      jest.spyOn(User, 'find').mockReturnValue({
        sort: jest.fn().mockReturnValue({
          skip: jest.fn().mockReturnValue({
            limit: jest.fn().mockResolvedValue([traderDoc]),
          }),
        }),
      });
      jest.spyOn(User, 'countDocuments').mockResolvedValue(1);
      jest.spyOn(Wallet, 'find').mockResolvedValue([traderWallet]);

      const res = await request(app)
        .get('/api/v1/admin/users?page=1&limit=10&search=aman')
        .set('Cookie', makeAuthCookie(adminId, 'admin'));

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.users).toHaveLength(1);
      expect(res.body.data.users[0].email).toBe('aman@example.com');
      expect(res.body.data.users[0].passwordHash).toBeUndefined();
      expect(res.body.data.users[0].wallet.balance).toBe('95000');
      expect(res.body.data.users[0].wallet.lockedBalance).toBe('500');
    });

    test('GET /api/v1/admin/stats returns platform, order, queue & circuit breaker metrics', async () => {
      mockAdminAuth();

      jest
        .spyOn(User, 'countDocuments')
        .mockResolvedValueOnce(10)
        .mockResolvedValueOnce(1);
      jest
        .spyOn(Order, 'countDocuments')
        .mockResolvedValueOnce(3)
        .mockResolvedValueOnce(20)
        .mockResolvedValueOnce(2)
        .mockResolvedValueOnce(1);
      jest.spyOn(Transaction, 'countDocuments').mockResolvedValue(20);
      jest.spyOn(Strategy, 'countDocuments').mockResolvedValue(4);

      const res = await request(app)
        .get('/api/v1/admin/stats')
        .set('Cookie', makeAuthCookie(adminId, 'admin'));

      expect(res.status).toBe(200);
      expect(res.body.data.users).toEqual({ total: 10, traders: 9, admins: 1 });
      expect(res.body.data.orders).toEqual({
        open: 3,
        filled: 20,
        cancelled: 2,
        rejected: 1,
        total: 26,
      });
      expect(res.body.data.transactions.total).toBe(20);
      expect(res.body.data.strategies.active).toBe(4);
      expect(res.body.data.infrastructure.postTradeQueue.queueName).toBe(
        'trade-post-processing'
      );
    });

    test('POST /api/v1/admin/users/:id/reset-wallet resets balance, cancels OPEN orders & clears assets in ACID txn', async () => {
      const traderId = new mongoose.Types.ObjectId();
      const traderDoc = new User({
        _id: traderId,
        name: 'Broke Trader',
        email: 'broke@example.com',
        passwordHash: 'hash',
        role: 'user',
      });

      jest.spyOn(User, 'findById').mockImplementation((id) => {
        if (String(id) === String(adminId)) {
          return {
            select: jest.fn().mockResolvedValue({ _id: adminId, role: 'admin' }),
          };
        }
        if (String(id) === String(traderId)) {
          return Promise.resolve(traderDoc);
        }
        return Promise.resolve(null);
      });

      jest.spyOn(Wallet, 'findOneAndUpdate').mockResolvedValue(
        new Wallet({
          userId: traderId,
          balance: '100000.00',
          lockedBalance: '0.00',
          currency: 'INR',
        })
      );
      jest.spyOn(Order, 'updateMany').mockResolvedValue({ modifiedCount: 2 });
      jest.spyOn(Asset, 'deleteMany').mockResolvedValue({ deletedCount: 3 });

      const res = await request(app)
        .post(`/api/v1/admin/users/${traderId.toString()}/reset-wallet`)
        .set('Cookie', makeAuthCookie(adminId, 'admin'));

      expect(res.status).toBe(200);
      expect(res.body.data.wallet.balance).toBe('100000');
      expect(res.body.data.wallet.lockedBalance).toBe('0');
      expect(res.body.data.resetSummary).toEqual({
        cancelledOpenOrders: 2,
        clearedAssetHoldings: 3,
        newBalance: '100000',
      });
      expect(mockSession.withTransaction).toHaveBeenCalledTimes(1);
      expect(mockSession.endSession).toHaveBeenCalledTimes(1);
    });

    test('prevents resetting an admin account (400 CANNOT_RESET_ADMIN) and rejects invalid IDs', async () => {
      const adminDoc = new User({
        _id: adminId,
        name: 'Admin',
        email: 'admin@example.com',
        passwordHash: 'hash',
        role: 'admin',
      });

      jest.spyOn(User, 'findById').mockImplementation(() => {
        const result = Promise.resolve(adminDoc);
        result.select = jest.fn().mockResolvedValue({ _id: adminId, role: 'admin' });
        return result;
      });

      const resetAdmin = await request(app)
        .post(`/api/v1/admin/users/${adminId.toString()}/reset-wallet`)
        .set('Cookie', makeAuthCookie(adminId, 'admin'));

      expect(resetAdmin.status).toBe(400);
      expect(resetAdmin.body.error.code).toBe('CANNOT_RESET_ADMIN');

      const badId = await request(app)
        .post('/api/v1/admin/users/not-a-valid-id/reset-wallet')
        .set('Cookie', makeAuthCookie(adminId, 'admin'));

      expect(badId.status).toBe(400);
      expect(badId.body.error.code).toBe('VALIDATION_ERROR');
    });
  });
});
