const { z } = require('zod');

const SUPPORTED_INTERVALS = ['1m', '5m', '15m', '1h', '1d'];

const symbolParamSchema = z.object({
  symbol: z
    .string({ error: 'Symbol is required' })
    .trim()
    .toUpperCase()
    .regex(
      /^[A-Z0-9._-]{2,20}$/,
      'Symbol must be 2–20 alphanumeric characters'
    ),
});

const candlesQuerySchema = z.object({
  interval: z.enum(SUPPORTED_INTERVALS).default('1d'),
  limit: z.coerce.number().int().min(10).max(200).default(50),
});

module.exports = {
  SUPPORTED_INTERVALS,
  symbolParamSchema,
  candlesQuerySchema,
};
