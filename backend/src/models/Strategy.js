const mongoose = require('mongoose');
const { applySchemaTransforms } = require('./decimal');

const INDICATOR_TYPES = ['SMA', 'EMA', 'RSI', 'BOLLINGER'];

const strategySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'userId is required'],
    },
    name: {
      type: String,
      required: [true, 'Strategy name is required'],
      trim: true,
      minlength: [2, 'Strategy name must be at least 2 characters long'],
      maxlength: [100, 'Strategy name cannot exceed 100 characters'],
    },
    indicatorType: {
      type: String,
      required: [true, 'Indicator type is required'],
      uppercase: true,
      enum: INDICATOR_TYPES,
    },
    // Flexible nested JSON config (SMA/EMA/RSI/BOLLINGER each have different params)
    params: {
      type: mongoose.Schema.Types.Mixed,
      required: [true, 'Strategy params are required'],
      validate: {
        validator(value) {
          return value !== null && typeof value === 'object' && !Array.isArray(value);
        },
        message: 'Strategy params must be a JSON object',
      },
    },
    symbol: {
      type: String,
      required: [true, 'Symbol is required'],
      uppercase: true,
      trim: true,
      minlength: [1, 'Symbol cannot be empty'],
      maxlength: [20, 'Symbol cannot exceed 20 characters'],
    },
    isActive: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Day-1 mandatory index: fast lookup of active strategies per user
strategySchema.index({ userId: 1, isActive: 1 });

applySchemaTransforms(strategySchema);

module.exports = mongoose.model('Strategy', strategySchema);
