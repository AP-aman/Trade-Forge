const axios = require('axios');
const CircuitBreaker = require('opossum');
const Decimal = require('decimal.js');
const pino = require('pino');

const env = require('../config/env');
const { redis } = require('../config/redis');
const { AppError } = require('../middlewares/error.middleware');

const logger = pino({
  name: 'pricing-service',
  level: env.LOG_LEVEL,
});

const PRICE_KEY_PREFIX = 'price:';
const CANDLE_KEY_PREFIX = 'candles:';
const PRICE_CHANNEL = 'price:ticks';
const PRICE_CACHE_TTL_SEC = 120;
const CANDLE_CACHE_TTL_SEC = 60;

const ASSET_CATALOG = Object.freeze({
  BTCUSDT: {
    symbol: 'BTCUSDT',
    name: 'Bitcoin',
    assetClass: 'CRYPTO',
    quoteCurrency: 'USDT',
    basePrice: '85000.00',
    precision: 2,
  },
  ETHUSDT: {
    symbol: 'ETHUSDT',
    name: 'Ethereum',
    assetClass: 'CRYPTO',
    quoteCurrency: 'USDT',
    basePrice: '2800.00',
    precision: 2,
  },
  SOLUSDT: {
    symbol: 'SOLUSDT',
    name: 'Solana',
    assetClass: 'CRYPTO',
    quoteCurrency: 'USDT',
    basePrice: '165.00',
    precision: 2,
  },
  RELIANCE: {
    symbol: 'RELIANCE',
    name: 'Reliance Industries',
    assetClass: 'STOCK',
    quoteCurrency: 'INR',
    basePrice: '1320.00',
    precision: 2,
    finnhubSymbol: 'RELIANCE.NS',
    alphaVantageSymbol: 'RELIANCE.BSE',
  },
  TCS: {
    symbol: 'TCS',
    name: 'Tata Consultancy Services',
    assetClass: 'STOCK',
    quoteCurrency: 'INR',
    basePrice: '4150.00',
    precision: 2,
    finnhubSymbol: 'TCS.NS',
    alphaVantageSymbol: 'TCS.BSE',
  },
  INFY: {
    symbol: 'INFY',
    name: 'Infosys',
    assetClass: 'STOCK',
    quoteCurrency: 'INR',
    basePrice: '1880.00',
    precision: 2,
    finnhubSymbol: 'INFY.NS',
    alphaVantageSymbol: 'INFY.BSE',
  },
});

const SUPPORTED_SYMBOLS = Object.freeze(Object.keys(ASSET_CATALOG));

const INTERVAL_SECONDS = Object.freeze({
  '1m': 60,
  '5m': 300,
  '15m': 900,
  '1h': 3600,
  '1d': 86400,
});

// Tracks last simulated prices per symbol for smooth mock ticks
const mockPriceState = new Map();

const getAssetMeta = (symbol) => {
  const normalized = String(symbol || '').trim().toUpperCase();
  const meta = ASSET_CATALOG[normalized];
  if (!meta) {
    throw new AppError(
      `Unsupported symbol '${normalized}'. Supported: ${SUPPORTED_SYMBOLS.join(', ')}`,
      400,
      'UNSUPPORTED_SYMBOL'
    );
  }
  return meta;
};

const toPriceString = (value, precision = 2) =>
  new Decimal(value).toFixed(precision);

/**
 * Generates a realistic Decimal-exact mock tick when external APIs fail or are disabled.
 */
const generateMockTick = (symbol) => {
  const meta = getAssetMeta(symbol);
  const base = new Decimal(meta.basePrice);
  const prev = mockPriceState.get(meta.symbol) || base;

  // Random-walk step between -0.50% and +0.50% computed strictly with Decimal
  const stepRatio = new Decimal(((Math.random() - 0.5) * 0.01).toFixed(6));
  let nextPrice = prev.mul(new Decimal(1).plus(stepRatio));

  // Keep mock price within +/- 15% of basePrice so simulated demos remain realistic
  const lowerBound = base.mul('0.85');
  const upperBound = base.mul('1.15');
  if (nextPrice.lt(lowerBound)) nextPrice = lowerBound;
  if (nextPrice.gt(upperBound)) nextPrice = upperBound;

  mockPriceState.set(meta.symbol, nextPrice);

  const changePct = nextPrice.minus(base).div(base).mul(100);

  return {
    symbol: meta.symbol,
    name: meta.name,
    assetClass: meta.assetClass,
    quoteCurrency: meta.quoteCurrency,
    price: toPriceString(nextPrice, meta.precision),
    changePercent24h: changePct.toFixed(2),
    source: 'mock',
    isSimulated: true,
    updatedAt: new Date().toISOString(),
  };
};

/**
 * Generates deterministic-looking Decimal-exact OHLCV mock candles for charts & fallback.
 */
const generateMockCandles = (symbol, interval = '1d', limit = 50) => {
  const meta = getAssetMeta(symbol);
  const stepSec = INTERVAL_SECONDS[interval] || 86400;
  const nowSec = Math.floor(Date.now() / 1000);
  const alignedEndSec = nowSec - (nowSec % stepSec);

  let currentClose = new Decimal(meta.basePrice);
  const candles = [];

  for (let i = limit - 1; i >= 0; i -= 1) {
    const time = alignedEndSec - i * stepSec;
    const deltaRatio = new Decimal(((Math.random() - 0.49) * 0.025).toFixed(6));
    const open = currentClose;
    const close = Decimal.max(
      open.mul('0.5'),
      open.mul(new Decimal(1).plus(deltaRatio))
    );
    const bodyHigh = Decimal.max(open, close);
    const bodyLow = Decimal.min(open, close);

    const wickUp = new Decimal((Math.random() * 0.01).toFixed(6));
    const wickDown = new Decimal((Math.random() * 0.01).toFixed(6));

    const high = bodyHigh.mul(new Decimal(1).plus(wickUp));
    const low = bodyLow.mul(new Decimal(1).minus(wickDown));
    const volume = new Decimal((100 + Math.random() * 900).toFixed(2));

    candles.push({
      time,
      open: toPriceString(open, meta.precision),
      high: toPriceString(high, meta.precision),
      low: toPriceString(low, meta.precision),
      close: toPriceString(close, meta.precision),
      volume: volume.toFixed(2),
    });

    currentClose = close;
  }

  return {
    symbol: meta.symbol,
    interval,
    source: 'mock',
    isSimulated: true,
    candles,
  };
};

// --- External Fetchers (Protected by Opossum Circuit Breakers) ---

const fetchExternalTick = async (symbol) => {
  const meta = getAssetMeta(symbol);

  if (meta.assetClass === 'CRYPTO') {
    const response = await axios.get(
      'https://api.binance.com/api/v3/ticker/24hr',
      {
        params: { symbol: meta.symbol },
        timeout: 3000,
      }
    );

    const lastPrice = response.data?.lastPrice;
    const changePct = response.data?.priceChangePercent ?? '0';
    if (!lastPrice) {
      throw new Error(`Binance ticker missing lastPrice for ${meta.symbol}`);
    }

    return {
      symbol: meta.symbol,
      name: meta.name,
      assetClass: meta.assetClass,
      quoteCurrency: meta.quoteCurrency,
      price: toPriceString(String(lastPrice), meta.precision),
      changePercent24h: new Decimal(String(changePct)).toFixed(2),
      source: 'binance',
      isSimulated: false,
      updatedAt: new Date().toISOString(),
    };
  }

  if (!env.FINNHUB_API_KEY) {
    throw new Error('FINNHUB_API_KEY not configured');
  }

  const response = await axios.get('https://finnhub.io/api/v1/quote', {
    params: {
      symbol: meta.finnhubSymbol || meta.symbol,
      token: env.FINNHUB_API_KEY,
    },
    timeout: 3000,
  });

  const currentPrice = response.data?.c;
  const changePct = response.data?.dp ?? 0;

  if (!currentPrice || Number(currentPrice) <= 0) {
    throw new Error(`Finnhub quote unavailable for ${meta.symbol}`);
  }

  return {
    symbol: meta.symbol,
    name: meta.name,
    assetClass: meta.assetClass,
    quoteCurrency: meta.quoteCurrency,
    price: toPriceString(String(currentPrice), meta.precision),
    changePercent24h: new Decimal(String(changePct)).toFixed(2),
    source: 'finnhub',
    isSimulated: false,
    updatedAt: new Date().toISOString(),
  };
};

const fetchExternalCandles = async (symbol, interval = '1d', limit = 50) => {
  const meta = getAssetMeta(symbol);

  if (meta.assetClass === 'CRYPTO') {
    const response = await axios.get('https://api.binance.com/api/v3/klines', {
      params: { symbol: meta.symbol, interval, limit },
      timeout: 4000,
    });

    if (!Array.isArray(response.data) || response.data.length === 0) {
      throw new Error(`Binance klines empty for ${meta.symbol}`);
    }

    const candles = response.data.map((row) => ({
      time: Math.floor(Number(row[0]) / 1000),
      open: toPriceString(String(row[1]), meta.precision),
      high: toPriceString(String(row[2]), meta.precision),
      low: toPriceString(String(row[3]), meta.precision),
      close: toPriceString(String(row[4]), meta.precision),
      volume: new Decimal(String(row[5])).toFixed(2),
    }));

    return {
      symbol: meta.symbol,
      interval,
      source: 'binance',
      isSimulated: false,
      candles,
    };
  }

  if (!env.ALPHA_VANTAGE_API_KEY) {
    throw new Error('ALPHA_VANTAGE_API_KEY not configured');
  }

  const response = await axios.get('https://www.alphavantage.co/query', {
    params: {
      function: 'TIME_SERIES_DAILY',
      symbol: meta.alphaVantageSymbol || meta.symbol,
      apikey: env.ALPHA_VANTAGE_API_KEY,
    },
    timeout: 5000,
  });

  const series = response.data?.['Time Series (Daily)'];
  if (!series || typeof series !== 'object') {
    throw new Error(`Alpha Vantage series unavailable for ${meta.symbol}`);
  }

  const candles = Object.entries(series)
    .slice(0, limit)
    .reverse()
    .map(([dateStr, bar]) => ({
      time: Math.floor(new Date(`${dateStr}T00:00:00Z`).getTime() / 1000),
      open: toPriceString(String(bar['1. open']), meta.precision),
      high: toPriceString(String(bar['2. high']), meta.precision),
      low: toPriceString(String(bar['3. low']), meta.precision),
      close: toPriceString(String(bar['4. close']), meta.precision),
      volume: new Decimal(String(bar['5. volume'])).toFixed(2),
    }));

  return {
    symbol: meta.symbol,
    interval,
    source: 'alpha_vantage',
    isSimulated: false,
    candles,
  };
};

// --- Circuit Breakers ---

const BREAKER_OPTIONS = {
  timeout: 4500,
  errorThresholdPercentage: 50,
  resetTimeout: 30_000,
  volumeThreshold: 3,
};

const tickCircuitBreaker = new CircuitBreaker(fetchExternalTick, BREAKER_OPTIONS);
const candleCircuitBreaker = new CircuitBreaker(fetchExternalCandles, BREAKER_OPTIONS);

tickCircuitBreaker.fallback((symbol) => generateMockTick(symbol));
candleCircuitBreaker.fallback((symbol, interval, limit) =>
  generateMockCandles(symbol, interval, limit)
);

tickCircuitBreaker.on('open', () => {
  logger.warn('Price tick circuit breaker opened — using mock fallback');
});
tickCircuitBreaker.on('close', () => {
  logger.info('Price tick circuit breaker closed — external API recovered');
});
candleCircuitBreaker.on('open', () => {
  logger.warn('Candle circuit breaker opened — using mock fallback');
});

const getCircuitBreakerStates = () => ({
  tickBreaker: {
    opened: tickCircuitBreaker.opened,
    halfOpen: tickCircuitBreaker.halfOpen,
  },
  candleBreaker: {
    opened: candleCircuitBreaker.opened,
    halfOpen: candleCircuitBreaker.halfOpen,
  },
});

const shutdownPricingBreakers = () => {
  tickCircuitBreaker.shutdown();
  candleCircuitBreaker.shutdown();
};

// --- Public Service API ---

const refreshSymbolPrice = async (symbol) => {
  const meta = getAssetMeta(symbol);

  const shouldBypassExternal =
    env.NODE_ENV === 'test' ||
    (meta.assetClass === 'STOCK' && !env.FINNHUB_API_KEY && env.ENABLE_MOCK_PRICES);

  const tick = shouldBypassExternal
    ? generateMockTick(meta.symbol)
    : await tickCircuitBreaker.fire(meta.symbol);

  const serialized = JSON.stringify(tick);
  await redis.set(
    `${PRICE_KEY_PREFIX}${meta.symbol}`,
    serialized,
    'EX',
    PRICE_CACHE_TTL_SEC
  );
  await redis.publish(PRICE_CHANNEL, serialized);

  return tick;
};

const refreshAllPrices = async () => {
  const results = await Promise.allSettled(
    SUPPORTED_SYMBOLS.map((sym) => refreshSymbolPrice(sym))
  );

  return results
    .filter((r) => r.status === 'fulfilled')
    .map((r) => r.value);
};

/**
 * Reads cached price from Redis (<2ms). Warms cache once if cold.
 */
const getCachedPrice = async (symbol) => {
  const meta = getAssetMeta(symbol);
  const raw = await redis.get(`${PRICE_KEY_PREFIX}${meta.symbol}`);

  if (raw) {
    return JSON.parse(raw);
  }

  return refreshSymbolPrice(meta.symbol);
};

/**
 * Batch-reads all supported symbol prices from Redis in one MGET call.
 */
const getAllCachedPrices = async () => {
  const keys = SUPPORTED_SYMBOLS.map((sym) => `${PRICE_KEY_PREFIX}${sym}`);
  const values = await redis.mget(keys);

  const missingIndices = [];
  const results = values.map((raw, idx) => {
    if (raw) return JSON.parse(raw);
    missingIndices.push(idx);
    return null;
  });

  if (missingIndices.length > 0) {
    await Promise.all(
      missingIndices.map(async (idx) => {
        results[idx] = await refreshSymbolPrice(SUPPORTED_SYMBOLS[idx]);
      })
    );
  }

  return results;
};

/**
 * Fetches OHLCV historical candles (Redis cached -> Circuit Breaker -> Mock fallback).
 */
const getHistoricalCandles = async (
  symbol,
  interval = '1d',
  limit = 50
) => {
  const meta = getAssetMeta(symbol);
  const cacheKey = `${CANDLE_KEY_PREFIX}${meta.symbol}:${interval}:${limit}`;

  const cached = await redis.get(cacheKey);
  if (cached) {
    return JSON.parse(cached);
  }

  const shouldBypassExternal =
    env.NODE_ENV === 'test' ||
    (meta.assetClass === 'STOCK' &&
      !env.ALPHA_VANTAGE_API_KEY &&
      env.ENABLE_MOCK_PRICES);

  const payload = shouldBypassExternal
    ? generateMockCandles(meta.symbol, interval, limit)
    : await candleCircuitBreaker.fire(meta.symbol, interval, limit);

  await redis.set(cacheKey, JSON.stringify(payload), 'EX', CANDLE_CACHE_TTL_SEC);
  return payload;
};

module.exports = {
  ASSET_CATALOG,
  SUPPORTED_SYMBOLS,
  PRICE_KEY_PREFIX,
  PRICE_CHANNEL,
  tickCircuitBreaker,
  candleCircuitBreaker,
  getAssetMeta,
  generateMockTick,
  generateMockCandles,
  getCircuitBreakerStates,
  shutdownPricingBreakers,
  refreshSymbolPrice,
  refreshAllPrices,
  getCachedPrice,
  getAllCachedPrices,
  getHistoricalCandles,
};
