process.env.NODE_ENV = 'test';
process.env.PORT = '5000';
process.env.LOG_LEVEL = 'silent';
process.env.MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/tradeforge_test';
process.env.REDIS_URL = process.env.REDIS_URL || 'redis://127.0.0.1:6379';
process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'test_jwt_secret_key_for_jest_suite_32chars';

const http = require('http');
const EventEmitter = require('events');
const request = require('supertest');
const axios = require('axios');
const WebSocket = require('ws');

const { app } = require('../src/app');
const redisConfig = require('../src/config/redis');
const pricingService = require('../src/services/pricing.service');
const {
  initPriceStream,
  closePriceStream,
} = require('../src/sockets/priceStream.socket');
const {
  startPricePoller,
  stopPricePoller,
  isPollerRunning,
} = require('../src/workers/pricePoller.worker');

describe('Market Pricing, Circuit Breaker & WebSocket API (Phase 4)', () => {
  const memoryCache = new Map();

  beforeEach(() => {
    memoryCache.clear();
    jest.restoreAllMocks();

    jest.spyOn(redisConfig.redis, 'get').mockImplementation(async (key) => {
      return memoryCache.has(key) ? memoryCache.get(key) : null;
    });

    jest.spyOn(redisConfig.redis, 'mget').mockImplementation(async (keys) => {
      return keys.map((key) =>
        memoryCache.has(key) ? memoryCache.get(key) : null
      );
    });

    jest
      .spyOn(redisConfig.redis, 'set')
      .mockImplementation(async (key, val) => {
        memoryCache.set(key, val);
        return 'OK';
      });

    jest.spyOn(redisConfig.redis, 'publish').mockResolvedValue(1);
  });

  afterAll(async () => {
    stopPricePoller();
    await closePriceStream();
    pricingService.shutdownPricingBreakers();
  });

  describe('GET /api/v1/prices & GET /api/v1/prices/:symbol', () => {
    test('returns all supported prices with string decimal values (zero JS Number)', async () => {
      const res = await request(app).get('/api/v1/prices');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.error).toBeNull();
      expect(res.body.data.prices).toHaveLength(
        pricingService.SUPPORTED_SYMBOLS.length
      );

      for (const tick of res.body.data.prices) {
        expect(typeof tick.price).toBe('string');
        expect(typeof tick.changePercent24h).toBe('string');
        expect(tick.isSimulated).toBe(true);
      }
    });

    test('reads cached price directly from Redis without hitting external APIs', async () => {
      const cachedTick = {
        symbol: 'BTCUSDT',
        name: 'Bitcoin',
        assetClass: 'CRYPTO',
        quoteCurrency: 'USDT',
        price: '86123.45',
        changePercent24h: '1.32',
        source: 'binance',
        isSimulated: false,
        updatedAt: new Date().toISOString(),
      };
      memoryCache.set('price:BTCUSDT', JSON.stringify(cachedTick));

      const axiosSpy = jest.spyOn(axios, 'get');
      const res = await request(app).get('/api/v1/prices/btcusdt');

      expect(res.status).toBe(200);
      expect(res.body.data).toEqual(cachedTick);
      expect(axiosSpy).not.toHaveBeenCalled();
    });

    test('returns 400 UNSUPPORTED_SYMBOL for unknown symbols', async () => {
      const res = await request(app).get('/api/v1/prices/FAKECOIN');

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('UNSUPPORTED_SYMBOL');
    });
  });

  describe('GET /api/v1/candles/:symbol', () => {
    test('returns OHLCV candles with string decimal values and caches in Redis', async () => {
      const res = await request(app).get(
        '/api/v1/candles/BTCUSDT?interval=1d&limit=15'
      );

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.symbol).toBe('BTCUSDT');
      expect(res.body.data.interval).toBe('1d');
      expect(res.body.data.candles).toHaveLength(15);

      const bar = res.body.data.candles[0];
      expect(typeof bar.open).toBe('string');
      expect(typeof bar.high).toBe('string');
      expect(typeof bar.low).toBe('string');
      expect(typeof bar.close).toBe('string');
      expect(typeof bar.volume).toBe('string');
      expect(memoryCache.has('candles:BTCUSDT:1d:15')).toBe(true);
    });

    test('rejects invalid interval or out-of-range limit with 400 VALIDATION_ERROR', async () => {
      const badInterval = await request(app).get(
        '/api/v1/candles/BTCUSDT?interval=99m'
      );
      expect(badInterval.status).toBe(400);
      expect(badInterval.body.error.code).toBe('VALIDATION_ERROR');

      const badLimit = await request(app).get(
        '/api/v1/candles/BTCUSDT?limit=999'
      );
      expect(badLimit.status).toBe(400);
      expect(badLimit.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('Circuit Breaker (opossum) + Mock Fallback', () => {
    test('falls back cleanly to simulated mock price and candles when external API fails', async () => {
      jest
        .spyOn(axios, 'get')
        .mockRejectedValue(new Error('Simulated network outage'));

      const tick = await pricingService.tickCircuitBreaker.fire('BTCUSDT');
      expect(tick.symbol).toBe('BTCUSDT');
      expect(tick.source).toBe('mock');
      expect(tick.isSimulated).toBe(true);
      expect(typeof tick.price).toBe('string');

      const candleRes = await pricingService.candleCircuitBreaker.fire(
        'BTCUSDT',
        '1h',
        12
      );
      expect(candleRes.symbol).toBe('BTCUSDT');
      expect(candleRes.source).toBe('mock');
      expect(candleRes.isSimulated).toBe(true);
      expect(candleRes.candles).toHaveLength(12);
    });
  });

  describe('Background Price Poller & WebSocket (/ws/prices)', () => {
    test('poller warms Redis cache and stops cleanly', async () => {
      await startPricePoller(60_000);
      expect(isPollerRunning()).toBe(true);
      expect(memoryCache.size).toBe(pricingService.SUPPORTED_SYMBOLS.length);

      stopPricePoller();
      expect(isPollerRunning()).toBe(false);
    });

    test('streams snapshot and filtered Pub/Sub ticks over WebSocket /ws/prices', async () => {
      class FakeSubscriber extends EventEmitter {
        constructor() {
          super();
          this.status = 'wait';
        }
        async connect() {
          this.status = 'ready';
        }
        async subscribe() {
          return 1;
        }
        async unsubscribe() {
          return 0;
        }
        async quit() {
          this.status = 'end';
        }
        disconnect() {
          this.status = 'end';
        }
      }

      const fakeSubscriber = new FakeSubscriber();
      const httpServer = http.createServer(app);
      let ws;

      try {
        await initPriceStream(httpServer, { subscriberClient: fakeSubscriber });

        await new Promise((resolve) => httpServer.listen(0, resolve));
        const { port } = httpServer.address();

        const received = [];
        ws = new WebSocket(`ws://127.0.0.1:${port}/ws/prices`);

        await new Promise((resolve, reject) => {
          ws.on('error', reject);
          ws.on('message', (raw) => {
            const parsed = JSON.parse(raw.toString());
            received.push(parsed);
            if (parsed.type === 'snapshot') {
              ws.send(JSON.stringify({ action: 'subscribe', symbols: ['BTCUSDT'] }));
            }
            if (parsed.type === 'subscribed') {
              fakeSubscriber.emit(
                'message',
                pricingService.PRICE_CHANNEL,
                JSON.stringify({ symbol: 'ETHUSDT', price: '2810.00' })
              );
              fakeSubscriber.emit(
                'message',
                pricingService.PRICE_CHANNEL,
                JSON.stringify({ symbol: 'BTCUSDT', price: '85200.00' })
              );
            }
            if (parsed.type === 'tick') {
              resolve();
            }
          });
        });

        expect(received.some((m) => m.type === 'connected')).toBe(true);
        expect(received.some((m) => m.type === 'snapshot')).toBe(true);
        const ticks = received.filter((m) => m.type === 'tick');
        expect(ticks).toHaveLength(1);
        expect(ticks[0].data.symbol).toBe('BTCUSDT');
        expect(ticks[0].data.price).toBe('85200.00');
      } finally {
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.terminate();
        }
        await closePriceStream();
        httpServer.closeAllConnections?.();
        await new Promise((resolve) => httpServer.close(() => resolve()));
      }
    });
  });
});
