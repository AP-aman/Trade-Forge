process.env.NODE_ENV = 'test';
process.env.PORT = '5000';
process.env.LOG_LEVEL = 'silent';
process.env.MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/tradeforge_test';
process.env.REDIS_URL = process.env.REDIS_URL || 'redis://127.0.0.1:6379';
process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'test_jwt_secret_key_for_jest_suite_32chars';

const request = require('supertest');
const axios = require('axios');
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
      expect(meRes.headers['cache-control']).toBe('no-store');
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

  describe('Google OAuth 2.0 Flow (/api/v1/auth/google)', () => {
    const origClientId = process.env.GOOGLE_CLIENT_ID;
    const origClientSecret = process.env.GOOGLE_CLIENT_SECRET;

    afterEach(() => {
      if (origClientId === undefined) delete process.env.GOOGLE_CLIENT_ID;
      else process.env.GOOGLE_CLIENT_ID = origClientId;
      if (origClientSecret === undefined) delete process.env.GOOGLE_CLIENT_SECRET;
      else process.env.GOOGLE_CLIENT_SECRET = origClientSecret;
    });

    test('redirects back cleanly with not_configured when Google OAuth keys are missing', async () => {
      delete process.env.GOOGLE_CLIENT_ID;
      delete process.env.GOOGLE_CLIENT_SECRET;

      const providersRes = await request(app).get('/api/v1/auth/providers');
      expect(providersRes.status).toBe(200);
      expect(providersRes.body.data.googleEnabled).toBe(false);

      const res = await request(app).get('/api/v1/auth/google');
      expect(res.status).toBe(302);
      expect(res.headers.location).toContain('/login?oauthError=not_configured');
    });

    test('rejects callback when CSRF state cookie is missing (cross-browser handoff)', async () => {
      process.env.GOOGLE_CLIENT_ID = 'test-google-client-id';
      process.env.GOOGLE_CLIENT_SECRET = 'test-google-client-secret';

      const res = await request(app).get(
        '/api/v1/auth/google/callback?code=fake-code&state=missing-cookie-state'
      );

      expect(res.status).toBe(302);
      expect(res.headers.location).toContain('/login?oauthError=invalid_state');
      const cookies = res.headers['set-cookie'] || [];
      expect(cookies.some((c) => c.startsWith(`${AUTH_COOKIE_NAME}=`) && !c.includes(`${AUTH_COOKIE_NAME}=;`))).toBe(false);
    });

    test('rejects callback when CSRF state cookie mismatches query state', async () => {
      process.env.GOOGLE_CLIENT_ID = 'test-google-client-id';
      process.env.GOOGLE_CLIENT_SECRET = 'test-google-client-secret';

      const res = await request(app)
        .get('/api/v1/auth/google/callback?code=fake-code&state=tampered-state')
        .set('Cookie', ['tradeforge_oauth_state=expected-state']);

      expect(res.status).toBe(302);
      expect(res.headers.location).toContain('/login?oauthError=invalid_state');
    });

    test('exchanges Google code, creates Google User + INR 100000 Wallet atomically, and sets JWT cookie', async () => {
      process.env.GOOGLE_CLIENT_ID = 'test-google-client-id';
      process.env.GOOGLE_CLIENT_SECRET = 'test-google-client-secret';

      const startRes = await request(app).get('/api/v1/auth/google');
      expect(startRes.status).toBe(302);
      expect(startRes.headers.location).toContain(
        'https://accounts.google.com/o/oauth2/v2/auth'
      );

      const redirectUrl = new URL(startRes.headers.location);
      const state = redirectUrl.searchParams.get('state');
      const stateCookie = startRes.headers['set-cookie']?.[0];
      expect(state).toBeTruthy();
      expect(stateCookie).toContain('tradeforge_oauth_state=');

      jest.spyOn(axios, 'post').mockResolvedValue({
        data: { access_token: 'google_access_token_123' },
      });
      jest.spyOn(axios, 'get').mockResolvedValue({
        data: {
          sub: 'google-sub-999',
          email: 'GoogleTrader@Example.com',
          email_verified: true,
          name: 'Google Trader',
        },
      });

      const uid = new mongoose.Types.ObjectId();
      jest.spyOn(User, 'findOne').mockResolvedValue(null);
      jest.spyOn(User, 'create').mockImplementation(async ([payload]) => {
        expect(payload.authProvider).toBe('google');
        expect(payload.googleId).toBe('google-sub-999');
        return [
          new User({
            _id: uid,
            name: payload.name,
            email: payload.email,
            authProvider: 'google',
            googleId: payload.googleId,
          }),
        ];
      });
      jest.spyOn(Wallet, 'create').mockImplementation(async ([payload]) => [
        new Wallet(payload),
      ]);

      const cbRes = await request(app)
        .get(
          `/api/v1/auth/google/callback?code=auth-code-123&state=${encodeURIComponent(state)}`
        )
        .set('Cookie', [stateCookie]);

      expect(cbRes.status).toBe(302);
      expect(cbRes.headers.location).toBe('http://localhost:3000/');
      const cookies = cbRes.headers['set-cookie'] || [];
      const authCookie = cookies.find(
        (c) => c.includes(`${AUTH_COOKIE_NAME}=`) && c.includes('HttpOnly')
      );
      expect(authCookie).toBeTruthy();
      const rawJwt = authCookie.split(';')[0].split('=')[1];
      const payload = JSON.parse(
        Buffer.from(rawJwt.split('.')[1], 'base64url').toString('utf8')
      );
      expect(payload.role).toBe('user');
    });

    test('gives clear message when Google-only account tries password login', async () => {
      const uid = new mongoose.Types.ObjectId();
      const googleUser = new User({
        _id: uid,
        name: 'Google Only',
        email: 'gonly@example.com',
        authProvider: 'google',
        googleId: 'g-123',
      });

      jest.spyOn(User, 'findOne').mockReturnValue({
        select: jest.fn().mockResolvedValue(googleUser),
      });

      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'gonly@example.com', password: 'SomePassword123' });

      expect(res.status).toBe(401);
      expect(res.body.error.message).toMatch(/Continue with Google/);
    });
  });
});
