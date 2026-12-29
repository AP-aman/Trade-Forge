const { z } = require('zod');

const transactionsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  symbol: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9._-]{2,20}$/, 'Invalid symbol filter')
    .optional(),
  side: z
    .string()
    .trim()
    .toUpperCase()
    .pipe(z.enum(['BUY', 'SELL']))
    .optional(),
});

const leaderboardQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

module.exports = {
  transactionsQuerySchema,
  leaderboardQuerySchema,
};
