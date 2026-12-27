const { z } = require('zod');
const Decimal = require('decimal.js');

const ORDER_SIDES = ['BUY', 'SELL'];
const ORDER_TYPES = ['MARKET', 'LIMIT', 'STOP_LOSS', 'TAKE_PROFIT'];
const ORDER_STATUSES = [
  'PENDING',
  'OPEN',
  'FILLED',
  'CANCELLED',
  'REJECTED',
  'EXPIRED',
];

const DECIMAL_STRING_REGEX = /^\d+(\.\d{1,8})?$/;
const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

const positiveDecimalString = (fieldName) =>
  z
    .string({
      error: `${fieldName} must be provided as a positive decimal string`,
    })
    .trim()
    .regex(
      DECIMAL_STRING_REGEX,
      `${fieldName} must be a positive decimal string (up to 8 decimal places)`
    )
    .refine((val) => new Decimal(val).gt(0), {
      message: `${fieldName} must be greater than 0`,
    });

const placeTradeSchema = z
  .object({
    symbol: z
      .string({ error: 'Symbol is required' })
      .trim()
      .toUpperCase()
      .regex(
        /^[A-Z0-9._-]{2,20}$/,
        'Symbol must be 2–20 alphanumeric characters'
      ),
    side: z
      .string({ error: 'Side is required' })
      .trim()
      .toUpperCase()
      .pipe(z.enum(ORDER_SIDES)),
    orderType: z
      .string()
      .trim()
      .toUpperCase()
      .default('MARKET')
      .pipe(z.enum(ORDER_TYPES)),
    quantity: positiveDecimalString('quantity'),
    targetPrice: positiveDecimalString('targetPrice').optional(),
  })
  .superRefine((data, ctx) => {
    if (data.orderType === 'MARKET' && data.targetPrice !== undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['targetPrice'],
        message:
          'targetPrice cannot be set for MARKET orders (live Redis price is used)',
      });
    }

    if (data.orderType !== 'MARKET' && data.targetPrice === undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['targetPrice'],
        message: `targetPrice is required for ${data.orderType} orders`,
      });
    }
  });

const ordersQuerySchema = z.object({
  status: z
    .string()
    .trim()
    .toUpperCase()
    .pipe(z.enum(ORDER_STATUSES))
    .optional(),
  symbol: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9._-]{2,20}$/, 'Invalid symbol filter')
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

const orderIdParamSchema = z.object({
  id: z
    .string({ error: 'Order ID is required' })
    .trim()
    .regex(OBJECT_ID_REGEX, 'Invalid order ID format'),
});

module.exports = {
  ORDER_SIDES,
  ORDER_TYPES,
  ORDER_STATUSES,
  placeTradeSchema,
  ordersQuerySchema,
  orderIdParamSchema,
};
