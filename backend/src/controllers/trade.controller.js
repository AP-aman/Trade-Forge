const tradeService = require('../services/trade.service');

const executeTrade = async (req, res, next) => {
  try {
    const payload = req.validated?.body || req.body;
    const result = await tradeService.placeTrade({
      userId: req.user.userId,
      ...payload,
      idempotencyKey: req.idempotencyKey,
    });

    return res.status(201).json({
      success: true,
      data: result,
      error: null,
    });
  } catch (err) {
    return next(err);
  }
};

const listOrders = async (req, res, next) => {
  try {
    const query = req.validated?.query || req.query;
    const result = await tradeService.getUserOrders(req.user.userId, query);

    return res.status(200).json({
      success: true,
      data: result,
      error: null,
    });
  } catch (err) {
    return next(err);
  }
};

const cancelOrder = async (req, res, next) => {
  try {
    const { id } = req.validated?.params || req.params;
    const result = await tradeService.cancelOrder(req.user.userId, id);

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
  executeTrade,
  listOrders,
  cancelOrder,
};
