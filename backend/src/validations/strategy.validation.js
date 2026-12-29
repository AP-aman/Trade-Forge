const { z } = require('zod');
const Decimal = require('decimal.js');

const { AppError } = require('../middlewares/error.middleware');
const { SUPPORTED_SYMBOLS } = require('../services/pricing.service');
const { SUPPORTED_INTERVALS } = require('./price.validation');

const INDICATOR_TYPES = ['SMA', 'EMA', 'RSI', 'BOLLINGER'];
const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;
const DECIMAL_STRING_REGEX = /^\d+(\.\d{1,8})?$/;

const orderQuantitySchema = z
  .union([z.string(), z.number().finite().positive()])
  .optional()
  .default('0.1')
  .transform((val) => String(val).trim())
  .refine(
    (val) => DECIMAL_STRING_REGEX.test(val) && new Decimal(val).gt(0),
    'orderQuantity must be a positive decimal up to 8 decimal places'
  );

const baseExecutionParams = {
  interval: z.enum(SUPPORTED_INTERVALS).default('1d'),
  orderQuantity: orderQuantitySchema,
  cooldownSeconds: z.coerce.number().int().min(5).max(86400).default(60),
};

const maParamsSchema = z
  .object({
    shortWindow: z.coerce.number().int().min(2).max(100).default(5),
    longWindow: z.coerce.number().int().min(3).max(200).default(20),
    ...baseExecutionParams,
  })
  .superRefine((data, ctx) => {
    if (data.shortWindow >= data.longWindow) {
      ctx.addIssue({
        code: 'custom',
        path: ['shortWindow'],
        message: 'shortWindow must be strictly less than longWindow',
      });
    }
  });

const rsiParamsSchema = z
  .object({
    period: z.coerce.number().int().min(2).max(50).default(14),
    oversold: z.coerce.number().min(5).max(49).default(30),
    overbought: z.coerce.number().min(51).max(95).default(70),
    ...baseExecutionParams,
  })
  .superRefine((data, ctx) => {
    if (data.oversold >= data.overbought) {
      ctx.addIssue({
        code: 'custom',
        path: ['oversold'],
        message: 'oversold threshold must be strictly less than overbought',
      });
    }
  });

const bollingerParamsSchema = z.object({
  period: z.coerce.number().int().min(5).max(100).default(20),
  stdDev: z.coerce.number().min(0.5).max(5).default(2),
  ...baseExecutionParams,
});

const PARAM_SCHEMAS_BY_INDICATOR = {
  SMA: maParamsSchema,
  EMA: maParamsSchema,
  RSI: rsiParamsSchema,
  BOLLINGER: bollingerParamsSchema,
};

/**
 * Validates and normalizes params cleanly for a specific indicatorType.
 */
const parseIndicatorParams = (indicatorType, rawParams = {}) => {
  const schema = PARAM_SCHEMAS_BY_INDICATOR[indicatorType];
  if (!schema) {
    throw new AppError(
      `Unsupported indicatorType '${indicatorType}'.`,
      400,
      'VALIDATION_ERROR'
    );
  }

  const parsed = schema.safeParse(rawParams ?? {});
  if (!parsed.success) {
    const message = parsed.error.issues
      .map((issue) => {
        const field = issue.path.length ? `${issue.path.join('.')}: ` : '';
        return `params.${field}${issue.message}`;
      })
      .join('; ');
    throw new AppError(message, 400, 'VALIDATION_ERROR');
  }

  return parsed.data;
};

const symbolSchema = z
  .string({ error: 'Symbol is required' })
  .trim()
  .toUpperCase()
  .refine((val) => SUPPORTED_SYMBOLS.includes(val), {
    message: `Symbol must be one of: ${SUPPORTED_SYMBOLS.join(', ')}`,
  });

const indicatorTypeSchema = z
  .string({ error: 'indicatorType is required' })
  .trim()
  .toUpperCase()
  .pipe(z.enum(INDICATOR_TYPES));

const createStrategySchema = z
  .object({
    name: z
      .string({ error: 'Strategy name is required' })
      .trim()
      .min(2, 'Strategy name must be at least 2 characters long')
      .max(100, 'Strategy name cannot exceed 100 characters'),
    symbol: symbolSchema,
    indicatorType: indicatorTypeSchema,
    params: z.record(z.string(), z.unknown()).optional().default({}),
  })
  .transform((data, ctx) => {
    try {
      const normalizedParams = parseIndicatorParams(
        data.indicatorType,
        data.params
      );
      return { ...data, params: normalizedParams };
    } catch (err) {
      ctx.addIssue({
        code: 'custom',
        path: ['params'],
        message: err.message,
      });
      return z.NEVER;
    }
  });

const updateStrategySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Strategy name must be at least 2 characters long')
      .max(100, 'Strategy name cannot exceed 100 characters')
      .optional(),
    symbol: symbolSchema.optional(),
    indicatorType: indicatorTypeSchema.optional(),
    params: z.record(z.string(), z.unknown()).optional(),
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.symbol !== undefined ||
      data.indicatorType !== undefined ||
      data.params !== undefined,
    { message: 'At least one field must be provided to update strategy' }
  );

const toggleStrategySchema = z
  .object({
    isActive: z.boolean().optional(),
  })
  .optional()
  .default({});

const strategyIdParamSchema = z.object({
  id: z
    .string({ error: 'Strategy ID is required' })
    .trim()
    .regex(OBJECT_ID_REGEX, 'Invalid strategy ID format'),
});

const runBacktestSchema = z.object({
  interval: z.enum(SUPPORTED_INTERVALS).optional(),
  limit: z.coerce.number().int().min(30).max(200).default(100),
  initialCapital: z
    .union([z.string(), z.number().finite().positive()])
    .optional()
    .default('100000.00')
    .transform((val) => String(val).trim())
    .refine(
      (val) =>
        DECIMAL_STRING_REGEX.test(val) &&
        new Decimal(val).gte(100) &&
        new Decimal(val).lte(100_000_000),
      'initialCapital must be a decimal between 100 and 100000000'
    ),
});

const listBacktestsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

module.exports = {
  INDICATOR_TYPES,
  parseIndicatorParams,
  createStrategySchema,
  updateStrategySchema,
  toggleStrategySchema,
  strategyIdParamSchema,
  runBacktestSchema,
  listBacktestsQuerySchema,
};
