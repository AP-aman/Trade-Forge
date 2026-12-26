const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const pino = require('pino');
const pinoHttp = require('pino-http');

const env = require('./config/env');
const { getDBStatus } = require('./config/db');
const { getRedisStatus } = require('./config/redis');

const logger = pino({
  name: 'tradeforge-api',
  level: env.LOG_LEVEL,
});

const app = express();

// Security & core middleware
app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN,
    credentials: true,
  })
);
app.use(cookieParser());
app.use(express.json({ limit: '10kb' }));
app.use(
  pinoHttp({
    logger,
    autoLogging: {
      ignore: (req) => req.url === '/health',
    },
  })
);

// Health check endpoint (standardized response envelope)
app.get('/health', (req, res) => {
  const mongoStatus = getDBStatus();
  const redisStatus = getRedisStatus();
  const isHealthy = mongoStatus === 'connected' && redisStatus === 'ready';

  const healthData = {
    status: isHealthy ? 'ok' : 'degraded',
    service: 'tradeforge-api',
    environment: env.NODE_ENV,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    dependencies: {
      mongodb: mongoStatus,
      redis: redisStatus,
    },
  };

  if (!isHealthy) {
    return res.status(503).json({
      success: false,
      data: healthData,
      error: {
        code: 'SERVICE_UNAVAILABLE',
        message: 'One or more dependencies are unavailable.',
      },
    });
  }

  return res.status(200).json({
    success: true,
    data: healthData,
    error: null,
  });
});

// 404 handler (Express 4 & 5 compatible)
app.use((req, res) => {
  return res.status(404).json({
    success: false,
    data: null,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found.`,
    },
  });
});

// Global error handler (standardized response envelope)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const statusCode =
    Number.isInteger(err.statusCode) && err.statusCode >= 400 && err.statusCode < 600
      ? err.statusCode
      : 500;

  if (statusCode >= 500) {
    req.log?.error({ err }, 'Unhandled server error') ||
      logger.error({ err }, 'Unhandled server error');
  }

  return res.status(statusCode).json({
    success: false,
    data: null,
    error: {
      code: err.code || 'INTERNAL_SERVER_ERROR',
      message:
        statusCode >= 500 && env.NODE_ENV === 'production'
          ? 'An unexpected internal error occurred.'
          : err.message || 'An unexpected error occurred.',
    },
  });
});

module.exports = { app, logger };
