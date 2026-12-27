const express = require('express');
const tradeController = require('../controllers/trade.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { tradeRateLimiter } = require('../middlewares/rateLimit.middleware');
const { requireIdempotency } = require('../middlewares/idempotency.middleware');
const { validate } = require('../middlewares/validate.middleware');
const {
  placeTradeSchema,
  ordersQuerySchema,
  orderIdParamSchema,
} = require('../validations/trade.validation');

const router = express.Router();

router.post(
  '/trade',
  requireAuth,
  tradeRateLimiter,
  requireIdempotency,
  validate(placeTradeSchema),
  tradeController.executeTrade
);

router.get(
  '/orders',
  requireAuth,
  validate(ordersQuerySchema, 'query'),
  tradeController.listOrders
);

router.delete(
  '/orders/:id',
  requireAuth,
  validate(orderIdParamSchema, 'params'),
  tradeController.cancelOrder
);

module.exports = router;
