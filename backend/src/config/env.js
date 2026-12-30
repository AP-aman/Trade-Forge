const dotenv = require('dotenv');
const { z } = require('zod');

dotenv.config({ quiet: process.env.NODE_ENV === 'test' });

const isValidMongoUri = (value) =>
  value.startsWith('mongodb://') || value.startsWith('mongodb+srv://');

const isValidRedisUrl = (value) =>
  value.startsWith('redis://') || value.startsWith('rediss://');

const isValidHttpUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const isValidWsUrl = (value) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'ws:' || parsed.protocol === 'wss:';
  } catch {
    return false;
  }
};

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),
  CORS_ORIGIN: z
    .string()
    .min(1)
    .default('http://localhost:3000')
    .refine(isValidHttpUrl, {
      message: 'CORS_ORIGIN must be a valid http:// or https:// URL',
    }),
  MONGODB_URI: z
    .string({
      error: 'MONGODB_URI is required (use a MongoDB Atlas replica set URI)',
    })
    .min(1, 'MONGODB_URI cannot be empty')
    .refine(isValidMongoUri, {
      message: 'MONGODB_URI must start with mongodb:// or mongodb+srv://',
    }),
  REDIS_URL: z
    .string()
    .min(1)
    .default('redis://127.0.0.1:6379')
    .refine(isValidRedisUrl, {
      message: 'REDIS_URL must start with redis:// or rediss://',
    }),
  JWT_SECRET: z
    .string({
      error: 'JWT_SECRET is required',
    })
    .min(32, 'JWT_SECRET must be at least 32 characters long'),
  JWT_EXPIRES_IN: z.string().min(1).default('7d'),
  GOOGLE_CLIENT_ID: z.string().optional().default(''),
  GOOGLE_CLIENT_SECRET: z.string().optional().default(''),
  GOOGLE_CALLBACK_URL: z
    .string()
    .default('http://localhost:5000/api/v1/auth/google/callback')
    .refine(isValidHttpUrl, {
      message: 'GOOGLE_CALLBACK_URL must be a valid http:// or https:// URL',
    }),
  FINNHUB_API_KEY: z.string().optional().default(''),
  ALPHA_VANTAGE_API_KEY: z.string().optional().default(''),
  BINANCE_WS_URL: z
    .string()
    .default('wss://stream.binance.com:9443/ws')
    .refine(isValidWsUrl, {
      message: 'BINANCE_WS_URL must start with ws:// or wss://',
    }),
  ENABLE_MOCK_PRICES: z
    .enum(['true', 'false'])
    .default('true')
    .transform((value) => value === 'true'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues.map((issue) => ({
    field: issue.path.join('.') || 'env',
    message: issue.message,
  }));

  console.error(
    JSON.stringify({
      level: 'fatal',
      msg: 'Invalid environment configuration',
      errors: details,
    })
  );
  process.exit(1);
}

module.exports = Object.freeze(parsed.data);
