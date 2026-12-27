const pino = require('pino');
const env = require('../config/env');

const fallbackLogger = pino({
  name: 'tradeforge-error',
  level: env.LOG_LEVEL,
});

/**
 * Operational application error carrying HTTP status code and machine-readable code.
 */
class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_SERVER_ERROR') {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

const notFoundHandler = (req, res) => {
  return res.status(404).json({
    success: false,
    data: null,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found.`,
    },
  });
};

const normalizeError = (err) => {
  if (err instanceof AppError) {
    return err;
  }

  if (err.type === 'entity.parse.failed') {
    return new AppError('Invalid JSON request body.', 400, 'INVALID_JSON');
  }

  if (err.code === 11000) {
    const key = Object.keys(err.keyPattern || err.keyValue || {})[0];
    if (key === 'email') {
      return new AppError(
        'An account with this email already exists.',
        409,
        'EMAIL_ALREADY_EXISTS'
      );
    }
    if (key === 'idempotencyKey') {
      return new AppError(
        'A trade with this Idempotency-Key has already been recorded.',
        409,
        'DUPLICATE_ORDER'
      );
    }
    return new AppError(
      key ? `${key} already exists.` : 'Duplicate resource conflict.',
      409,
      'DUPLICATE_RESOURCE'
    );
  }

  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors || {})
      .map((item) => item.message)
      .join('; ');
    return new AppError(
      details || 'Database validation failed.',
      400,
      'VALIDATION_ERROR'
    );
  }

  if (err.name === 'CastError') {
    return new AppError(
      `Invalid value for ${err.path || 'identifier'}.`,
      400,
      'INVALID_ID'
    );
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return new AppError(
      'Invalid or expired authentication token.',
      401,
      'UNAUTHORIZED'
    );
  }

  const statusCode =
    Number.isInteger(err.statusCode) && err.statusCode >= 400 && err.statusCode < 600
      ? err.statusCode
      : 500;

  return new AppError(
    err.message || 'An unexpected error occurred.',
    statusCode,
    err.code || 'INTERNAL_SERVER_ERROR'
  );
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  const normalized = normalizeError(err);

  if (normalized.statusCode >= 500) {
    req.log?.error({ err }, 'Unhandled server error') ||
      fallbackLogger.error({ err }, 'Unhandled server error');
  }

  const message =
    normalized.statusCode >= 500 && env.NODE_ENV === 'production'
      ? 'An unexpected internal error occurred.'
      : normalized.message;

  return res.status(normalized.statusCode).json({
    success: false,
    data: null,
    error: {
      code: normalized.code,
      message,
    },
  });
};

module.exports = {
  AppError,
  notFoundHandler,
  errorHandler,
};
