const mongoose = require('mongoose');
const { decimalField, applySchemaTransforms } = require('./decimal');

const assetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'userId is required'],
    },
    symbol: {
      type: String,
      required: [true, 'Symbol is required'],
      uppercase: true,
      trim: true,
      minlength: [1, 'Symbol cannot be empty'],
      maxlength: [20, 'Symbol cannot exceed 20 characters'],
    },
    quantity: decimalField({
      required: true,
      defaultValue: '0',
      nonNegative: true,
    }),
    avgBuyPrice: decimalField({
      required: true,
      defaultValue: '0',
      nonNegative: true,
    }),
  },
  {
    timestamps: true,
  }
);

// Day-1 mandatory unique compound index: one consolidated holding row per user + symbol
assetSchema.index({ userId: 1, symbol: 1 }, { unique: true });

applySchemaTransforms(assetSchema);

module.exports = mongoose.model('Asset', assetSchema);
