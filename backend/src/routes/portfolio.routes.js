const express = require('express');
const portfolioController = require('../controllers/portfolio.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const { validate } = require('../middlewares/validate.middleware');
const {
  transactionsQuerySchema,
  leaderboardQuerySchema,
} = require('../validations/portfolio.validation');

const router = express.Router();

router.get('/portfolio', requireAuth, portfolioController.getPortfolio);
router.get(
  '/transactions',
  requireAuth,
  validate(transactionsQuerySchema, 'query'),
  portfolioController.getTransactions
);
router.get(
  '/notifications',
  requireAuth,
  portfolioController.getNotifications
);
router.get(
  '/leaderboard',
  validate(leaderboardQuerySchema, 'query'),
  portfolioController.getLeaderboard
);

module.exports = router;
