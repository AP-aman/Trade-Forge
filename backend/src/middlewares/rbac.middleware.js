const { User } = require('../models');
const { AppError } = require('./error.middleware');

/**
 * Authorizes requests by verifying the user's live role from MongoDB.
 */
const requireRole = (...allowedRoles) => async (req, res, next) => {
  try {
    if (!req.user || !req.user.userId) {
      return next(
        new AppError('Authentication required. Please log in.', 401, 'UNAUTHORIZED')
      );
    }

    const user = await User.findById(req.user.userId).select('role');
    if (!user) {
      return next(
        new AppError(
          'Authentication required. Account not found.',
          401,
          'UNAUTHORIZED'
        )
      );
    }

    if (!allowedRoles.includes(user.role)) {
      return next(
        new AppError(
          'Forbidden: insufficient permissions for this action.',
          403,
          'FORBIDDEN'
        )
      );
    }

    req.user.role = user.role;
    return next();
  } catch (err) {
    return next(err);
  }
};

module.exports = { requireRole };
