const express = require('express');
const feedbackController = require('../controllers/feedback.controller');
const { optionalAuth } = require('../middlewares/auth.middleware');
const { feedbackRateLimiter } = require('../middlewares/rateLimit.middleware');
const { validate } = require('../middlewares/validate.middleware');
const { createFeedbackSchema } = require('../validations/feedback.validation');

const router = express.Router();

router.post(
  '/',
  optionalAuth,
  feedbackRateLimiter,
  validate(createFeedbackSchema, 'body'),
  feedbackController.submitFeedback
);

module.exports = router;
