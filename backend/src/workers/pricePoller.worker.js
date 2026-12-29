const pino = require('pino');
const env = require('../config/env');
const { getDBStatus } = require('../config/db');
const { refreshAllPrices } = require('../services/pricing.service');
const { matchOpenOrdersForTicks } = require('../services/orderMatcher.service');
const { evaluateActiveStrategiesForTicks } = require('../services/strategy.service');

const logger = pino({
  name: 'price-poller',
  level: env.LOG_LEVEL,
});

const DEFAULT_POLL_INTERVAL_MS = 3000;

let pollTimer = null;
let isRunning = false;
let isPolling = false;

const runPollCycle = async () => {
  if (!isRunning || isPolling) return;

  isPolling = true;
  try {
    const ticks = await refreshAllPrices();
    if (getDBStatus() === 'connected') {
      await matchOpenOrdersForTicks(ticks);
      try {
        await evaluateActiveStrategiesForTicks(ticks);
      } catch (algoErr) {
        logger.error({ err: algoErr }, 'Active algo strategy evaluation failed');
      }
    }
  } catch (err) {
    logger.error({ err }, 'Price poll cycle failed');
  } finally {
    isPolling = false;
  }
};

const scheduleNextPoll = (intervalMs) => {
  if (!isRunning) return;

  pollTimer = setTimeout(async () => {
    await runPollCycle();
    scheduleNextPoll(intervalMs);
  }, intervalMs);

  pollTimer.unref();
};

/**
 * Starts the single shared background market poller (populates Redis + Pub/Sub).
 */
const startPricePoller = async (intervalMs = DEFAULT_POLL_INTERVAL_MS) => {
  if (isRunning) return;

  isRunning = true;
  logger.info({ intervalMs }, 'Starting background market price poller');

  await runPollCycle();
  scheduleNextPoll(intervalMs);
};

const stopPricePoller = () => {
  if (!isRunning) return;

  isRunning = false;
  if (pollTimer) {
    clearTimeout(pollTimer);
    pollTimer = null;
  }
  logger.info('Background market price poller stopped');
};

const isPollerRunning = () => isRunning;

module.exports = {
  DEFAULT_POLL_INTERVAL_MS,
  startPricePoller,
  stopPricePoller,
  isPollerRunning,
};
