const mongoose = require('mongoose');
const { decimalField, applySchemaTransforms } = require('./decimal');

const equityPointSchema = new mongoose.Schema(
  {
    timestamp: {
      type: Date,
      required: [true, 'Equity point timestamp is required'],
    },
    equity: decimalField({
      required: true,
      nonNegative: true,
    }),
  },
  { _id: false }
);

applySchemaTransforms(equityPointSchema);

const backtestResultSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'userId is required'],
    },
    strategyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Strategy',
      required: [true, 'strategyId is required'],
    },
    dateRange: {
      from: {
        type: Date,
        required: [true, 'dateRange.from is required'],
      },
      to: {
        type: Date,
        required: [true, 'dateRange.to is required'],
      },
    },
    roi: decimalField({ required: true }),
    winRate: decimalField({ required: true, nonNegative: true }),
    maxDrawdown: decimalField({ required: true }),
    sharpeRatio: decimalField({ required: true }),
    profitFactor: decimalField({ required: false, nonNegative: true }),
    equityCurve: {
      type: [equityPointSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

backtestResultSchema.pre('validate', function () {
  if (
    this.dateRange &&
    this.dateRange.from &&
    this.dateRange.to &&
    this.dateRange.to <= this.dateRange.from
  ) {
    this.invalidate(
      'dateRange.to',
      'dateRange.to must be later than dateRange.from'
    );
  }
});

// Day-1 mandatory index: latest backtest results per user
backtestResultSchema.index({ userId: 1, createdAt: -1 });

applySchemaTransforms(backtestResultSchema);

module.exports = mongoose.model('BacktestResult', backtestResultSchema);
