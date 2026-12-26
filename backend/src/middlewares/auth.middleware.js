const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { AppError } = require('./error.middleware');

const AUTH_COOKIE_NAME = 'tradeforge_token';

/**
 * Verifies the HttpOnly JWT cookie and attaches req.user = { userId, role }.
 */
const requireAuth = (req, res, next) => {
  const token = req.cookies?.[AUTH_COOKIE_NAME];

  if (!token) {
    return next(
      new AppError('Authentication required. Please log in.', 401, 'UNAUTHORIZED')
    );
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);

    if (!decoded || !decoded.sub) {
      return next(
        new AppError('Invalid authentication token.', 401, 'UNAUTHORIZED')
      );
    }

    req.user = {
      userId: decoded.sub,
      role: decoded.role || 'user',
    };

    return next();
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  AUTH_COOKIE_NAME,
  requireAuth,
};
