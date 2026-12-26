const mongoose = require('mongoose');
const { decimalField, applySchemaTransforms } = require('./decimal');

const walletSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'userId is required'],
    },
    balance: decimalField({
      required: true,
      defaultValue: '0.00',
      nonNegative: true,
    }),
    lockedBalance: decimalField({
      required: true,
      defaultValue: '0.00',
      nonNegative: true,
    }),
    currency: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      default: 'INR',
      enum: ['INR', 'USD'],
    },
  },
  {
    timestamps: true,
  }
);

// Day-1 mandatory unique index: strictly one wallet per user
walletSchema.index({ userId: 1 }, { unique: true });

applySchemaTransforms(walletSchema);

module.exports = mongoose.model('Wallet', walletSchema);
