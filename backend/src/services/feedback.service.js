const { User, Feedback } = require('../models');
const { AppError } = require('../middlewares/error.middleware');

/**
 * Persists user/guest website feedback in MongoDB.
 */
const submitFeedback = async ({
  userId = null,
  name,
  email,
  category,
  rating,
  message,
  pagePath = '/',
}) => {
  let resolvedName = name || 'Guest Trader';
  let resolvedEmail = email || '';

  if (userId) {
    const account = await User.findById(userId).select('name email');
    if (account) {
      resolvedName = name || account.name || 'Trader';
      resolvedEmail = email || account.email || '';
    }
  }

  const doc = await Feedback.create({
    userId: userId || null,
    name: resolvedName,
    email: resolvedEmail,
    category,
    rating,
    message,
    pagePath,
    status: 'NEW',
  });

  return doc.toJSON();
};

/**
 * Lists submitted feedback entries with status filters and summary metrics for Admin Console.
 */
const listFeedback = async ({ page = 1, limit = 20, status, category } = {}) => {
  const filter = {};
  if (status) filter.status = status;
  if (category) filter.category = category;

  const skip = (page - 1) * limit;

  const [items, total, statusGroups, ratingSummary] = await Promise.all([
    Feedback.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Feedback.countDocuments(filter),
    Feedback.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Feedback.aggregate([
      {
        $group: {
          _id: null,
          avgRating: { $avg: '$rating' },
          totalAll: { $sum: 1 },
        },
      },
    ]),
  ]);

  const countsByStatus = { NEW: 0, REVIEWED: 0, RESOLVED: 0 };
  for (const row of statusGroups) {
    if (row?._id && Object.prototype.hasOwnProperty.call(countsByStatus, row._id)) {
      countsByStatus[row._id] = row.count;
    }
  }

  const aggRow = ratingSummary[0];
  const averageRating =
    aggRow && typeof aggRow.avgRating === 'number'
      ? Number(aggRow.avgRating.toFixed(1))
      : 0;

  return {
    feedback: items.map((item) => item.toJSON()),
    summary: {
      totalAll: aggRow?.totalAll || 0,
      newCount: countsByStatus.NEW,
      reviewedCount: countsByStatus.REVIEWED,
      resolvedCount: countsByStatus.RESOLVED,
      averageRating,
    },
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

/**
 * Updates triage status on a feedback record (NEW -> REVIEWED -> RESOLVED).
 */
const updateFeedbackStatus = async (id, status) => {
  const updated = await Feedback.findByIdAndUpdate(
    id,
    { status },
    { new: true, runValidators: true }
  );

  if (!updated) {
    throw new AppError('Feedback entry not found.', 404, 'FEEDBACK_NOT_FOUND');
  }

  return updated.toJSON();
};

module.exports = {
  submitFeedback,
  listFeedback,
  updateFeedbackStatus,
};
