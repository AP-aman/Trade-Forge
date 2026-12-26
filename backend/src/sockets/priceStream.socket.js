const { WebSocketServer, WebSocket } = require('ws');
const pino = require('pino');

const env = require('../config/env');
const redisConfig = require('../config/redis');
const {
  PRICE_CHANNEL,
  SUPPORTED_SYMBOLS,
  getAllCachedPrices,
} = require('../services/pricing.service');

const logger = pino({
  name: 'price-socket',
  level: env.LOG_LEVEL,
});

const WS_PRICE_PATH = '/ws/prices';
const HEARTBEAT_INTERVAL_MS = 30_000;

let wss = null;
let subscriber = null;
let heartbeatTimer = null;

const safeSend = (ws, payload) => {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
};

const handleClientMessage = (ws, rawMessage) => {
  let msg;
  try {
    msg = JSON.parse(rawMessage.toString());
  } catch {
    return safeSend(ws, {
      type: 'error',
      error: { code: 'INVALID_JSON', message: 'WebSocket message must be JSON.' },
    });
  }

  const action = String(msg?.action || '').toLowerCase();
  const incomingSymbols = Array.isArray(msg?.symbols)
    ? msg.symbols
        .map((s) => String(s).trim().toUpperCase())
        .filter((s) => SUPPORTED_SYMBOLS.includes(s))
    : [];

  if (action === 'subscribe') {
    if (!ws.subscribedSymbols) {
      ws.subscribedSymbols = new Set();
    }
    incomingSymbols.forEach((s) => ws.subscribedSymbols.add(s));
    return safeSend(ws, {
      type: 'subscribed',
      symbols: Array.from(ws.subscribedSymbols),
    });
  }

  if (action === 'unsubscribe') {
    if (ws.subscribedSymbols) {
      incomingSymbols.forEach((s) => ws.subscribedSymbols.delete(s));
    }
    return safeSend(ws, {
      type: 'unsubscribed',
      symbols: ws.subscribedSymbols ? Array.from(ws.subscribedSymbols) : [],
    });
  }

  return safeSend(ws, {
    type: 'error',
    error: {
      code: 'UNSUPPORTED_ACTION',
      message: "Supported actions: 'subscribe', 'unsubscribe'.",
    },
  });
};

const broadcastTick = (tick) => {
  if (!wss) return;

  wss.clients.forEach((client) => {
    if (client.readyState !== WebSocket.OPEN) return;

    // If client hasn't set an explicit filter, stream all ticks; otherwise filter
    if (
      client.subscribedSymbols &&
      !client.subscribedSymbols.has(tick.symbol)
    ) {
      return;
    }

    safeSend(client, { type: 'tick', data: tick });
  });
};

/**
 * Attaches the /ws/prices WebSocket server and subscribes to Redis Pub/Sub ticks.
 */
const initPriceStream = async (httpServer, { subscriberClient } = {}) => {
  if (wss) return wss;

  subscriber =
    subscriberClient ||
    redisConfig.createRedisClient({ connectionName: 'ws-price-subscriber' });
  await subscriber.connect();
  await subscriber.subscribe(PRICE_CHANNEL);

  subscriber.on('message', (channel, rawMessage) => {
    if (channel !== PRICE_CHANNEL) return;
    try {
      const tick = JSON.parse(rawMessage);
      broadcastTick(tick);
    } catch (err) {
      logger.error({ err }, 'Failed to parse Redis Pub/Sub price tick');
    }
  });

  wss = new WebSocketServer({
    server: httpServer,
    path: WS_PRICE_PATH,
  });

  wss.on('connection', async (ws) => {
    ws.isAlive = true;
    ws.subscribedSymbols = null; // null = receive all symbols until client filters

    ws.on('pong', () => {
      ws.isAlive = true;
    });

    ws.on('message', (data) => handleClientMessage(ws, data));

    safeSend(ws, {
      type: 'connected',
      data: {
        channel: PRICE_CHANNEL,
        supportedSymbols: SUPPORTED_SYMBOLS,
      },
    });

    try {
      const snapshot = await getAllCachedPrices();
      safeSend(ws, { type: 'snapshot', data: snapshot });
    } catch (err) {
      logger.warn({ err }, 'Failed to send initial price snapshot to WS client');
    }
  });

  heartbeatTimer = setInterval(() => {
    if (!wss) return;
    wss.clients.forEach((ws) => {
      if (ws.isAlive === false) {
        return ws.terminate();
      }
      ws.isAlive = false;
      ws.ping();
    });
  }, HEARTBEAT_INTERVAL_MS);
  heartbeatTimer.unref();

  logger.info({ path: WS_PRICE_PATH }, 'WebSocket price stream initialized');
  return wss;
};

const closePriceStream = async () => {
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }

  if (wss) {
    wss.clients.forEach((client) => client.terminate());
    await new Promise((resolve) => wss.close(() => resolve()));
    wss = null;
  }

  if (subscriber) {
    try {
      if (subscriber.status === 'ready') {
        await subscriber.unsubscribe(PRICE_CHANNEL);
        await subscriber.quit();
      } else {
        subscriber.disconnect();
      }
    } catch {
      subscriber.disconnect();
    }
    subscriber = null;
  }

  logger.info('WebSocket price stream closed');
};

module.exports = {
  WS_PRICE_PATH,
  initPriceStream,
  closePriceStream,
};
