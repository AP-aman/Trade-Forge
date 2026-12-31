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
const { User, Feedback } = require('../src/models');
const pricingService = require('../src/services/pricing.service');
const { AUTH_COOKIE_NAME } = require('../src/middlewares/auth.middleware');

const makeAuthCookie = (userId, role = 'user') => {
  const token = jwt.sign({ sub: userId.toString(), role }, env.JWT_SECRET, {
    expiresIn: '1h',
  });
  return [`${AUTH_COOKIE_NAME}=${token}`];
};

describe('Website Feedback API & Admin Inbox', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(() => {
    pricingService.shutdownPricingBreakers();
  });

  describe('POST /api/v1/feedback', () => {
    test('allows unauthenticated visitor to submit feedback with rating and category', async () => {
      jest.spyOn(Feedback, 'create').mockImplementation(async (payload) => {
        expect(payload.userId).toBeNull();
        expect(payload.status).toBe('NEW');
        expect(payload.category).toBe('UI_UX');
        expect(payload.rating).toBe(5);
        return new Feedback({
          _id: new mongoose.Types.ObjectId(),
          ...payload,
        });
      });

      const res = await request(app).post('/api/v1/feedback').send({
        name: 'Rahul Verma',
        email: 'rahul@example.com',
        category: 'ui_ux',
        rating: 5,
        message: 'Parrot green theme aur live terminal layout kaafi smooth laga.',
        pagePath: '/strategies',
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.feedback.name).toBe('Rahul Verma');
      expect(res.body.data.feedback.status).toBe('NEW');
      expect(res.body.data.feedback.pagePath).toBe('/strategies');
    });

    test('attaches authenticated account identity when signed-in cookie is sent', async () => {
      const uid = new mongoose.Types.ObjectId();
      jest.spyOn(User, 'findById').mockReturnValue({
        select: jest.fn().mockResolvedValue({
          _id: uid,
          name: 'Aman Trader',
          email: 'aman@tradeforge.dev',
        }),
      });
      jest.spyOn(Feedback, 'create').mockImplementation(async (payload) => {
        expect(String(payload.userId)).toBe(String(uid));
        expect(payload.name).toBe('Aman Trader');
        expect(payload.email).toBe('aman@tradeforge.dev');
        return new Feedback({
          _id: new mongoose.Types.ObjectId(),
          ...payload,
        });
      });

      const res = await request(app)
        .post('/api/v1/feedback')
        .set('Cookie', makeAuthCookie(uid, 'user'))
        .send({
          category: 'ALGO_ENGINE',
          rating: 4,
          message: 'Backtest metrics panel works fast on 1D candles.',
          pagePath: '/portfolio',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.feedback.category).toBe('ALGO_ENGINE');
      expect(res.body.data.feedback.name).toBe('Aman Trader');
    });

    test('rejects invalid rating or short message with 400 VALIDATION_ERROR', async () => {
      const uid = new mongoose.Types.ObjectId();
      const res = await request(app)
        .post('/api/v1/feedback')
        .set('Cookie', makeAuthCookie(uid, 'user'))
        .send({
          rating: 7,
          message: 'hi',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    test('enforces rate limit after 5 submissions from the same user', async () => {
      const uid = new mongoose.Types.ObjectId();
      const cookie = makeAuthCookie(uid, 'user');
      jest.spyOn(User, 'findById').mockReturnValue({
        select: jest.fn().mockResolvedValue({
          _id: uid,
          name: 'Spam Tester',
          email: 'spam@example.com',
        }),
      });
      jest.spyOn(Feedback, 'create').mockImplementation(async (payload) => {
        return new Feedback({
          _id: new mongoose.Types.ObjectId(),
          ...payload,
        });
      });

      for (let i = 0; i < 5; i += 1) {
        const okRes = await request(app)
          .post('/api/v1/feedback')
          .set('Cookie', cookie)
          .send({
            category: 'BUG',
            rating: 3,
            message: `Rate limit check message number ${i + 1}`,
          });
        expect(okRes.status).toBe(201);
      }

      const blockedRes = await request(app)
        .post('/api/v1/feedback')
        .set('Cookie', cookie)
        .send({
          category: 'BUG',
          rating: 3,
          message: 'Sixth submission should trigger 429 limit',
        });

      expect(blockedRes.status).toBe(429);
      expect(blockedRes.body.error.code).toBe('RATE_LIMIT_EXCEEDED');
    });
  });

  describe('Admin Feedback Routes (/api/v1/admin/feedback)', () => {
    test('returns 401 when unauthenticated and 403 for non-admin users', async () => {
      const unauth = await request(app).get('/api/v1/admin/feedback');
      expect(unauth.status).toBe(401);

      const traderId = new mongoose.Types.ObjectId();
      jest.spyOn(User, 'findById').mockReturnValue({
        select: jest.fn().mockResolvedValue({ _id: traderId, role: 'user' }),
      });

      const forbidden = await request(app)
        .get('/api/v1/admin/feedback')
        .set('Cookie', makeAuthCookie(traderId, 'user'));
      expect(forbidden.status).toBe(403);
      expect(forbidden.body.error.code).toBe('FORBIDDEN');
    });

    test('lists feedback summary + updates status for verified admins', async () => {
      const adminId = new mongoose.Types.ObjectId();
      const fbId = new mongoose.Types.ObjectId();
      jest.spyOn(User, 'findById').mockReturnValue({
        select: jest.fn().mockResolvedValue({ _id: adminId, role: 'admin' }),
      });

      const sampleDoc = new Feedback({
        _id: fbId,
        name: 'Priya Sharma',
        email: 'priya@example.com',
        category: 'FEATURE',
        rating: 5,
        message: 'Add dark-mode hotkey tooltip in order ticket.',
        pagePath: '/',
        status: 'NEW',
      });

      jest.spyOn(Feedback, 'find').mockReturnValue({
        sort: jest.fn().mockReturnValue({
          skip: jest.fn().mockReturnValue({
            limit: jest.fn().mockResolvedValue([sampleDoc]),
          }),
        }),
      });
      jest.spyOn(Feedback, 'countDocuments').mockResolvedValue(1);
      jest
        .spyOn(Feedback, 'aggregate')
        .mockResolvedValueOnce([{ _id: 'NEW', count: 1 }])
        .mockResolvedValueOnce([{ _id: null, avgRating: 5, totalAll: 1 }]);

      const listRes = await request(app)
        .get('/api/v1/admin/feedback')
        .set('Cookie', makeAuthCookie(adminId, 'admin'));

      expect(listRes.status).toBe(200);
      expect(listRes.body.data.summary).toEqual({
        totalAll: 1,
        newCount: 1,
        reviewedCount: 0,
        resolvedCount: 0,
        averageRating: 5,
      });
      expect(listRes.body.data.feedback).toHaveLength(1);

      const updatedDoc = new Feedback({
        _id: fbId,
        name: 'Priya Sharma',
        email: 'priya@example.com',
        category: 'FEATURE',
        rating: 5,
        message: 'Add dark-mode hotkey tooltip in order ticket.',
        pagePath: '/',
        status: 'RESOLVED',
      });
      jest.spyOn(Feedback, 'findByIdAndUpdate').mockResolvedValue(updatedDoc);

      const patchRes = await request(app)
        .patch(`/api/v1/admin/feedback/${fbId}`)
        .set('Cookie', makeAuthCookie(adminId, 'admin'))
        .send({ status: 'RESOLVED' });

      expect(patchRes.status).toBe(200);
      expect(patchRes.body.data.feedback.status).toBe('RESOLVED');
    });

    test('returns 404 FEEDBACK_NOT_FOUND when updating missing entry', async () => {
      const adminId = new mongoose.Types.ObjectId();
      const missingId = new mongoose.Types.ObjectId();
      jest.spyOn(User, 'findById').mockReturnValue({
        select: jest.fn().mockResolvedValue({ _id: adminId, role: 'admin' }),
      });
      jest.spyOn(Feedback, 'findByIdAndUpdate').mockResolvedValue(null);

      const res = await request(app)
        .patch(`/api/v1/admin/feedback/${missingId}`)
        .set('Cookie', makeAuthCookie(adminId, 'admin'))
        .send({ status: 'REVIEWED' });

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('FEEDBACK_NOT_FOUND');
    });
  });
});
