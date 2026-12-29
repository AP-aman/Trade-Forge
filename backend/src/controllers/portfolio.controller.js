const portfolioService = require('../services/portfolio.service');

const getPortfolio = async (req, res, next) => {
  try {
    const summary = await portfolioService.getPortfolioSummary(req.user.userId);

    return res.status(200).json({
      success: true,
      data: summary,
      error: null,
    });
  } catch (err) {
    return next(err);
  }
};

const getTransactions = async (req, res, next) => {
  try {
    const query = req.validated?.query || req.query;
    const result = await portfolioService.getTransactionHistory(
      req.user.userId,
      query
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

const getLeaderboard = async (req, res, next) => {
  try {
    const { limit } = req.validated?.query || req.query;
    const result = await portfolioService.getLeaderboard(limit);

    return res.status(200).json({
      success: true,
      data: result,
      error: null,
    });
  } catch (err) {
    return next(err);
  }
};

const getNotifications = async (req, res, next) => {
  try {
    const result = await portfolioService.getUserNotifications(req.user.userId);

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
  getPortfolio,
  getTransactions,
  getLeaderboard,
  getNotifications,
};
