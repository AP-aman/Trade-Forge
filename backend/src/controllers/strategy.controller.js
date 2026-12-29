const strategyService = require('../services/strategy.service');
const backtestService = require('../services/backtest.service');

const createStrategy = async (req, res, next) => {
  try {
    const body = req.validated?.body || req.body;
    const strategy = await strategyService.createStrategy(req.user.userId, body);

    return res.status(201).json({
      success: true,
      data: { strategy },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
};

const listStrategies = async (req, res, next) => {
  try {
    const result = await strategyService.listStrategies(req.user.userId);

    return res.status(200).json({
      success: true,
      data: result,
      error: null,
    });
  } catch (err) {
    return next(err);
  }
};

const getStrategy = async (req, res, next) => {
  try {
    const id = req.validated?.params?.id || req.params.id;
    const strategy = await strategyService.getStrategyById(req.user.userId, id);

    return res.status(200).json({
      success: true,
      data: { strategy },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
};

const updateStrategy = async (req, res, next) => {
  try {
    const id = req.validated?.params?.id || req.params.id;
    const body = req.validated?.body || req.body;
    const strategy = await strategyService.updateStrategy(
      req.user.userId,
      id,
      body
    );

    return res.status(200).json({
      success: true,
      data: { strategy },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
};

const toggleStrategy = async (req, res, next) => {
  try {
    const id = req.validated?.params?.id || req.params.id;
    const body = req.validated?.body || req.body || {};
    const strategy = await strategyService.toggleStrategy(
      req.user.userId,
      id,
      body.isActive
    );

    return res.status(200).json({
      success: true,
      data: { strategy },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
};

const deleteStrategy = async (req, res, next) => {
  try {
    const id = req.validated?.params?.id || req.params.id;
    const result = await strategyService.deleteStrategy(req.user.userId, id);

    return res.status(200).json({
      success: true,
      data: result,
      error: null,
    });
  } catch (err) {
    return next(err);
  }
};

const runBacktest = async (req, res, next) => {
  try {
    const id = req.validated?.params?.id || req.params.id;
    const body = req.validated?.body || req.body || {};
    const result = await backtestService.runBacktest(req.user.userId, id, body);

    return res.status(201).json({
      success: true,
      data: result,
      error: null,
    });
  } catch (err) {
    return next(err);
  }
};

const getStrategyBacktests = async (req, res, next) => {
  try {
    const id = req.validated?.params?.id || req.params.id;
    const query = req.validated?.query || req.query;
    const result = await backtestService.getStrategyBacktests(
      req.user.userId,
      id,
      query.limit
    );

    return res.status(200).json({
      success: true,
      data: result,
      error: null,
    });
  } catch (err) {
    return next(err);
  }
};

const listBacktests = async (req, res, next) => {
  try {
    const query = req.validated?.query || req.query;
    const result = await backtestService.listUserBacktests(
      req.user.userId,
      query.limit
    );

    return res.status(200).json({
      success: true,
      data: result,
      error: null,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  createStrategy,
  listStrategies,
  getStrategy,
  updateStrategy,
  toggleStrategy,
  deleteStrategy,
  runBacktest,
  getStrategyBacktests,
  listBacktests,
};
