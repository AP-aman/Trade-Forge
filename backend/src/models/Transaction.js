const mongoose = require('mongoose');
const { decimalField, applySchemaTransforms } = require('./decimal');

const transactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'userId is required'],
      immutable: true,
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: [true, 'orderId is required'],
      immutable: true,
    },
    symbol: {
      type: String,
      required: [true, 'Symbol is required'],
      uppercase: true,
      trim: true,
      minlength: [1, 'Symbol cannot be empty'],
      maxlength: [20, 'Symbol cannot exceed 20 characters'],
      immutable: true,
    },
    side: {
      type: String,
      required: [true, 'Side is required'],
      uppercase: true,
      enum: ['BUY', 'SELL'],
      immutable: true,
    },
    price: {
      ...decimalField({ required: true, positive: true }),
      immutable: true,
    },
    quantity: {
      ...decimalField({ required: true, positive: true }),
      immutable: true,
    },
    totalAmount: {
      ...decimalField({ required: true, positive: true }),
      immutable: true,
    },
    idempotencyKey: {
      type: String,
      required: [true, 'idempotencyKey is required'],
      trim: true,
      minlength: [8, 'idempotencyKey must be at least 8 characters long'],
      maxlength: [128, 'idempotencyKey cannot exceed 128 characters'],
      immutable: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Day-1 mandatory indexes
transactionSchema.index({ userId: 1, createdAt: -1 });
transactionSchema.index({ idempotencyKey: 1 }, { unique: true });

// Enforce append-only immutability on the ledger
const rejectMutation = function () {
  throw new Error('Transaction ledger records are immutable and cannot be modified or deleted');
};

[
  'updateOne',
  'updateMany',
  'findOneAndUpdate',
  'replaceOne',
  'findOneAndReplace',
  'deleteOne',
  'deleteMany',
  'findOneAndDelete',
].forEach((op) => {
  transactionSchema.pre(op, rejectMutation);
});

applySchemaTransforms(transactionSchema);

module.exports = mongoose.model('Transaction', transactionSchema);
