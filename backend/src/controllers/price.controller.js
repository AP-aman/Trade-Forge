const pricingService = require('../services/pricing.service');

const getAllPrices = async (req, res, next) => {
  try {
    const prices = await pricingService.getAllCachedPrices();

    return res.status(200).json({
      success: true,
      data: {
        prices,
        circuitBreakers: pricingService.getCircuitBreakerStates(),
      },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
};

const getPriceBySymbol = async (req, res, next) => {
  try {
    const { symbol } = req.validated?.params || req.params;
    const tick = await pricingService.getCachedPrice(symbol);

    return res.status(200).json({
      success: true,
      data: tick,
      error: null,
    });
  } catch (err) {
    return next(err);
  }
};

const getCandlesBySymbol = async (req, res, next) => {
  try {
    const { symbol } = req.validated?.params || req.params;
    const { interval, limit } = req.validated?.query || req.query;

    const candleData = await pricingService.getHistoricalCandles(
      symbol,
      interval,
      limit
    );

    return res.status(200).json({
      success: true,
      data: candleData,
      error: null,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getAllPrices,
  getPriceBySymbol,
  getCandlesBySymbol,
};
