const http = require('http');
const env = require('./src/config/env');
const { app, logger } = require('./src/app');
const { connectDB, disconnectDB } = require('./src/config/db');
const { connectRedis, disconnectRedis } = require('./src/config/redis');
const {
  startPricePoller,
  stopPricePoller,
} = require('./src/workers/pricePoller.worker');
const {
  startPostTradeWorker,
  closePostTradeWorker,
} = require('./src/workers/postTrade.worker');
const {
  initPriceStream,
  closePriceStream,
} = require('./src/sockets/priceStream.socket');
const { shutdownPricingBreakers } = require('./src/services/pricing.service');

const SHUTDOWN_TIMEOUT_MS = 10_000;

const server = http.createServer(app);
let isShuttingDown = false;

const closeHttpServer = () =>
  new Promise((resolve) => {
    if (!server.listening) {
      return resolve();
    }
    server.close((err) => {
      if (err) {
        logger.error({ err }, 'Error closing HTTP server');
      }
      resolve();
    });
  });

const gracefulShutdown = async (signal, exitCode = 0) => {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;

  logger.info({ signal }, 'Graceful shutdown initiated');

  const forceTimer = setTimeout(() => {
    logger.fatal('Graceful shutdown timed out; forcing exit');
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  forceTimer.unref();

  try {
    stopPricePoller();
    await closePriceStream();
    await closePostTradeWorker();
    shutdownPricingBreakers();
    await closeHttpServer();
    await disconnectRedis();
    await disconnectDB();
    logger.info('Graceful shutdown completed cleanly');
  } catch (err) {
    logger.error({ err }, 'Error during graceful shutdown');
    exitCode = 1;
  } finally {
    clearTimeout(forceTimer);
    process.exit(exitCode);
  }
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM', 0));
process.on('SIGINT', () => gracefulShutdown('SIGINT', 0));

process.on('unhandledRejection', (reason) => {
  logger.fatal({ err: reason }, 'Unhandled promise rejection');
  gracefulShutdown('unhandledRejection', 1);
});

process.on('uncaughtException', (err) => {
  logger.fatal({ err }, 'Uncaught exception');
  gracefulShutdown('uncaughtException', 1);
});

const startServer = async () => {
  try {
    await connectDB();
    await connectRedis();
    await startPostTradeWorker();
    await initPriceStream(server);
    await startPricePoller();

    server.listen(env.PORT, () => {
      logger.info(
        { port: env.PORT, env: env.NODE_ENV },
        `TradeForge API listening on http://localhost:${env.PORT}`
      );
    });
  } catch (err) {
    logger.fatal({ err }, 'Failed to start TradeForge API');
    stopPricePoller();
    await closePriceStream().catch(() => {});
    await closePostTradeWorker().catch(() => {});
    shutdownPricingBreakers();
    await disconnectRedis().catch(() => {});
    await disconnectDB().catch(() => {});
    process.exit(1);
  }
};

startServer();
