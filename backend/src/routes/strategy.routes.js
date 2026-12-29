const express = require('express');
const strategyController = require('../controllers/strategy.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validate.middleware');
const {
  createStrategySchema,
  updateStrategySchema,
  toggleStrategySchema,
  strategyIdParamSchema,
  runBacktestSchema,
  listBacktestsQuerySchema,
} = require('../validations/strategy.validation');

const router = express.Router();

// All strategy & backtest routes require authentication
router.use(requireAuth);

router.post(
  '/strategies',
  validate(createStrategySchema),
  strategyController.createStrategy
);

router.get('/strategies', strategyController.listStrategies);

router.get(
  '/strategies/:id',
  validate(strategyIdParamSchema, 'params'),
  strategyController.getStrategy
);

router.patch(
  '/strategies/:id',
  validate(strategyIdParamSchema, 'params'),
  validate(updateStrategySchema),
  strategyController.updateStrategy
);

router.patch(
  '/strategies/:id/toggle',
  validate(strategyIdParamSchema, 'params'),
  validate(toggleStrategySchema),
  strategyController.toggleStrategy
);

router.delete(
  '/strategies/:id',
  validate(strategyIdParamSchema, 'params'),
  strategyController.deleteStrategy
);

router.post(
  '/strategies/:id/backtest',
  validate(strategyIdParamSchema, 'params'),
  validate(runBacktestSchema),
  strategyController.runBacktest
);

router.get(
  '/strategies/:id/backtests',
  validate(strategyIdParamSchema, 'params'),
  validate(listBacktestsQuerySchema, 'query'),
  strategyController.getStrategyBacktests
);

router.get(
  '/backtests',
  validate(listBacktestsQuerySchema, 'query'),
  strategyController.listBacktests
);

module.exports = router;
