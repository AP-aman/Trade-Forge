const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const pino = require('pino');
const pinoHttp = require('pino-http');

const env = require('./config/env');
const { getDBStatus } = require('./config/db');
const { getRedisStatus } = require('./config/redis');
const authRoutes = require('./routes/auth.routes');
const priceRoutes = require('./routes/price.routes');
const tradeRoutes = require('./routes/trade.routes');
const portfolioRoutes = require('./routes/portfolio.routes');
const strategyRoutes = require('./routes/strategy.routes');
const adminRoutes = require('./routes/admin.routes');
const feedbackRoutes = require('./routes/feedback.routes');
const {
  notFoundHandler,
  errorHandler,
} = require('./middlewares/error.middleware');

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

// API v1 routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/feedback', feedbackRoutes);
app.use('/api/v1', priceRoutes);
app.use('/api/v1', tradeRoutes);
app.use('/api/v1', portfolioRoutes);
app.use('/api/v1', strategyRoutes);
app.use('/api/v1/admin', adminRoutes);

// 404 & global error handlers
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = { app, logger };
