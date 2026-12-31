const feedbackService = require('../services/feedback.service');

const submitFeedback = async (req, res, next) => {
  try {
    const payload = req.validated?.body || req.body;
    const saved = await feedbackService.submitFeedback({
      userId: req.user?.userId || null,
      ...payload,
    });

    return res.status(201).json({
      success: true,
      data: { feedback: saved },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
};

const listFeedback = async (req, res, next) => {
  try {
    const query = req.validated?.query || req.query;
    const result = await feedbackService.listFeedback(query);

    return res.status(200).json({
      success: true,
      data: result,
      error: null,
    });
  } catch (err) {
    return next(err);
  }
};

const updateStatus = async (req, res, next) => {
  try {
    const { id } = req.validated?.params || req.params;
    const { status } = req.validated?.body || req.body;
    const updated = await feedbackService.updateFeedbackStatus(id, status);

    return res.status(200).json({
      success: true,
      data: { feedback: updated },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  submitFeedback,
  listFeedback,
  updateStatus,
};
