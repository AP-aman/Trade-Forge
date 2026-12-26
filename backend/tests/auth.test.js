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
const bcrypt = require('bcryptjs');

const { app } = require('../src/app');
const { User, Wallet } = require('../src/models');
const { AUTH_COOKIE_NAME } = require('../src/middlewares/auth.middleware');

describe('Auth & Virtual Wallet API (/api/v1/auth)', () => {
  let mockSession;

  beforeEach(() => {
    jest.restoreAllMocks();

    mockSession = {
      withTransaction: jest.fn(async (fn) => fn()),
      endSession: jest.fn(async () => {}),
    };

    jest
      .spyOn(mongoose, 'startSession')
      .mockResolvedValue(mockSession);
  });

  describe('POST /api/v1/auth/register', () => {
    test('creates user + INR 100000 wallet in an ACID transaction and sets HttpOnly cookie', async () => {
      const uid = new mongoose.Types.ObjectId();

      jest.spyOn(User, 'findOne').mockResolvedValue(null);
      jest.spyOn(User, 'create').mockImplementation(async ([payload]) => {
        expect(payload.passwordHash).not.toBe('StrongPass123');
        expect(bcrypt.getRounds(payload.passwordHash)).toBe(12);
        return [
          new User({
            _id: uid,
            name: payload.name,
            email: payload.email,
            passwordHash: payload.passwordHash,
          }),
        ];
      });

      jest.spyOn(Wallet, 'create').mockImplementation(async ([payload]) => {
        expect(payload.balance).toBe('100000.00');
        expect(payload.lockedBalance).toBe('0.00');
        expect(payload.currency).toBe('INR');
        return [
          new Wallet({
            userId: payload.userId,
            balance: payload.balance,
            lockedBalance: payload.lockedBalance,
            currency: payload.currency,
          }),
        ];
      });

      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Aman Puri',
          email: '  AMAN@Example.COM ',
          password: 'StrongPass123',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.error).toBeNull();
      expect(res.body.data.user.email).toBe('aman@example.com');
      expect(res.body.data.user.passwordHash).toBeUndefined();
      expect(res.body.data.wallet.balance).toBe('100000');
      expect(res.body.data.wallet.lockedBalance).toBe('0');
      expect(res.body.data.wallet.currency).toBe('INR');

      const setCookie = res.headers['set-cookie']?.[0] || '';
      expect(setCookie).toContain(`${AUTH_COOKIE_NAME}=`);
      expect(setCookie).toContain('HttpOnly');
      expect(setCookie).toContain('SameSite=Lax');

      expect(mockSession.withTransaction).toHaveBeenCalledTimes(1);
      expect(mockSession.endSession).toHaveBeenCalledTimes(1);
    });

    test('returns 400 VALIDATION_ERROR for invalid email or short password', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'A',
          email: 'invalid-email',
          password: '123',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.data).toBeNull();
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    test('returns 409 EMAIL_ALREADY_EXISTS when email is already registered', async () => {
      jest.spyOn(User, 'findOne').mockResolvedValue({ _id: new mongoose.Types.ObjectId() });

      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Aman Puri',
          email: 'aman@example.com',
          password: 'StrongPass123',
        });

      expect(res.status).toBe(409);
      expect(res.body).toEqual({
        success: false,
        data: null,
        error: {
          code: 'EMAIL_ALREADY_EXISTS',
          message: 'An account with this email already exists.',
        },
      });
    });

    test('ends Mongoose session if transaction fails partway', async () => {
      jest.spyOn(User, 'findOne').mockResolvedValue(null);
      jest.spyOn(User, 'create').mockResolvedValue([
        new User({
          name: 'Aman',
          email: 'aman@example.com',
          passwordHash: 'hashed',
        }),
      ]);
      jest
        .spyOn(Wallet, 'create')
        .mockRejectedValue(new Error('Simulated DB failure'));

      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Aman Puri',
          email: 'aman@example.com',
          password: 'StrongPass123',
        });

      expect(res.status).toBe(500);
      expect(res.body.success).toBe(false);
      expect(mockSession.endSession).toHaveBeenCalledTimes(1);
    });
  });

  describe('POST /api/v1/auth/login', () => {
    test('authenticates valid credentials and sets HttpOnly cookie', async () => {
      const uid = new mongoose.Types.ObjectId();
      const passwordHash = await bcrypt.hash('StrongPass123', 10);
      const userDoc = new User({
        _id: uid,
        name: 'Aman Puri',
        email: 'aman@example.com',
        passwordHash,
      });
      const walletDoc = new Wallet({
        userId: uid,
        balance: '100000.00',
        lockedBalance: '0.00',
        currency: 'INR',
      });

      jest.spyOn(User, 'findOne').mockReturnValue({
        select: jest.fn().mockResolvedValue(userDoc),
      });
      jest.spyOn(Wallet, 'findOne').mockResolvedValue(walletDoc);

      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'AMAN@example.com',
          password: 'StrongPass123',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.email).toBe('aman@example.com');
      expect(res.body.data.user.passwordHash).toBeUndefined();
      expect(res.body.data.wallet.balance).toBe('100000');

      const setCookie = res.headers['set-cookie']?.[0] || '';
      expect(setCookie).toContain(`${AUTH_COOKIE_NAME}=`);
      expect(setCookie).toContain('HttpOnly');
    });

    test('returns 401 INVALID_CREDENTIALS for wrong password', async () => {
      const passwordHash = await bcrypt.hash('StrongPass123', 10);
      const userDoc = new User({
        name: 'Aman Puri',
        email: 'aman@example.com',
        passwordHash,
      });

      jest.spyOn(User, 'findOne').mockReturnValue({
        select: jest.fn().mockResolvedValue(userDoc),
      });

      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'aman@example.com',
          password: 'WrongPassword',
        });

      expect(res.status).toBe(401);
      expect(res.body).toEqual({
        success: false,
        data: null,
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid email or password.',
        },
      });
    });
  });

  describe('GET /api/v1/auth/me & POST /api/v1/auth/logout', () => {
    test('returns 401 UNAUTHORIZED without auth cookie', async () => {
      const res = await request(app).get('/api/v1/auth/me');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    test('returns 401 UNAUTHORIZED for tampered JWT cookie', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Cookie', [`${AUTH_COOKIE_NAME}=invalid.jwt.token`]);

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    test('returns profile + wallet when authenticated and clears cookie on logout', async () => {
      const uid = new mongoose.Types.ObjectId();
      const userDoc = new User({
        _id: uid,
        name: 'Aman Puri',
        email: 'aman@example.com',
        passwordHash: await bcrypt.hash('StrongPass123', 10),
      });
      const walletDoc = new Wallet({
        userId: uid,
        balance: '100000.00',
        lockedBalance: '0.00',
        currency: 'INR',
      });

      jest.spyOn(User, 'findOne').mockReturnValue({
        select: jest.fn().mockResolvedValue(userDoc),
      });
      jest.spyOn(Wallet, 'findOne').mockResolvedValue(walletDoc);

      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'aman@example.com', password: 'StrongPass123' });

      const cookie = loginRes.headers['set-cookie'];

      jest.spyOn(User, 'findById').mockResolvedValue(userDoc);
      jest.spyOn(Wallet, 'findOne').mockResolvedValue(walletDoc);

      const meRes = await request(app)
        .get('/api/v1/auth/me')
        .set('Cookie', cookie);

      expect(meRes.status).toBe(200);
      expect(meRes.body.success).toBe(true);
      expect(meRes.body.data.user.email).toBe('aman@example.com');
      expect(meRes.body.data.wallet.balance).toBe('100000');

      const logoutRes = await request(app).post('/api/v1/auth/logout');
      expect(logoutRes.status).toBe(200);
      expect(logoutRes.body.success).toBe(true);
      const clearedCookie = logoutRes.headers['set-cookie']?.[0] || '';
      expect(clearedCookie).toContain(`${AUTH_COOKIE_NAME}=;`);
    });
  });
});
