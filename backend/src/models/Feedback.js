const mongoose = require('mongoose');
const { applySchemaTransforms } = require('./decimal');

const FEEDBACK_CATEGORIES = ['UI_UX', 'BUG', 'FEATURE', 'ALGO_ENGINE', 'OTHER'];
const FEEDBACK_STATUSES = ['NEW', 'REVIEWED', 'RESOLVED'];

const feedbackSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    name: {
      type: String,
      trim: true,
      maxlength: [80, 'Name cannot exceed 80 characters'],
      default: 'Guest Trader',
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: [120, 'Email cannot exceed 120 characters'],
      default: '',
    },
    category: {
      type: String,
      required: true,
      uppercase: true,
      enum: FEEDBACK_CATEGORIES,
      default: 'UI_UX',
    },
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: [1, 'Rating must be between 1 and 5'],
      max: [5, 'Rating must be between 1 and 5'],
    },
    message: {
      type: String,
      required: [true, 'Feedback message is required'],
      trim: true,
      minlength: [5, 'Feedback message must be at least 5 characters'],
      maxlength: [1000, 'Feedback message cannot exceed 1000 characters'],
    },
    pagePath: {
      type: String,
      trim: true,
      maxlength: [200, 'Page path cannot exceed 200 characters'],
      default: '/',
    },
    status: {
      type: String,
      required: true,
      uppercase: true,
      enum: FEEDBACK_STATUSES,
      default: 'NEW',
    },
  },
  {
    timestamps: true,
  }
);

feedbackSchema.index({ createdAt: -1 });
feedbackSchema.index({ status: 1, createdAt: -1 });

applySchemaTransforms(feedbackSchema);

const Feedback = mongoose.model('Feedback', feedbackSchema);

module.exports = Feedback;
module.exports.FEEDBACK_CATEGORIES = FEEDBACK_CATEGORIES;
module.exports.FEEDBACK_STATUSES = FEEDBACK_STATUSES;
