const mongoose = require('mongoose');
const { decimalField, applySchemaTransforms } = require('./decimal');

const ORDER_SIDES = ['BUY', 'SELL'];
const ORDER_TYPES = ['MARKET', 'LIMIT', 'STOP_LOSS', 'TAKE_PROFIT'];
const ORDER_STATUSES = [
  'PENDING',
  'OPEN',
  'FILLED',
  'CANCELLED',
  'REJECTED',
  'EXPIRED',
];

const orderSchema = new mongoose.Schema(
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
    side: {
      type: String,
      required: [true, 'Order side is required'],
      uppercase: true,
      enum: ORDER_SIDES,
    },
    orderType: {
      type: String,
      required: [true, 'Order type is required'],
      uppercase: true,
      enum: ORDER_TYPES,
    },
    targetPrice: decimalField({
      required: function () {
        return this.orderType !== 'MARKET';
      },
      positive: true,
    }),
    filledPrice: decimalField({
      required: false,
      positive: true,
    }),
    quantity: decimalField({
      required: true,
      positive: true,
    }),
    status: {
      type: String,
      required: true,
      uppercase: true,
      enum: ORDER_STATUSES,
      default: 'PENDING',
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: 300,
    },
    filledAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Day-1 mandatory indexes
orderSchema.index({ symbol: 1, status: 1 });
orderSchema.index({ userId: 1, createdAt: -1 });

applySchemaTransforms(orderSchema);

module.exports = mongoose.model('Order', orderSchema);
