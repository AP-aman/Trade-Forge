const express = require('express');
const priceController = require('../controllers/price.controller');
const { validate } = require('../middlewares/validate.middleware');
const {
  symbolParamSchema,
  candlesQuerySchema,
} = require('../validations/price.validation');

const router = express.Router();

router.get('/prices', priceController.getAllPrices);
router.get(
  '/prices/:symbol',
  validate(symbolParamSchema, 'params'),
  priceController.getPriceBySymbol
);
router.get(
  '/candles/:symbol',
  validate(symbolParamSchema, 'params'),
  validate(candlesQuerySchema, 'query'),
  priceController.getCandlesBySymbol
);

module.exports = router;
