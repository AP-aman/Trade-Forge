const mongoose = require('mongoose');
const Decimal = require('decimal.js');
const pino = require('pino');

const env = require('../config/env');
const {
  Wallet,
  Order,
  Transaction,
  toDecimal128,
  decimalToString,
} = require('../models');
const tradeService = require('./trade.service');
const { enqueuePostTradeJob } = require('../workers/postTrade.worker');
const { AppError } = require('../middlewares/error.middleware');

const logger = pino({
  name: 'order-matcher',
  level: env.LOG_LEVEL,
});

/**
 * Evaluates whether an OPEN Limit, Stop-Loss, or Take-Profit order triggers at livePrice.
 */
const shouldTriggerOrder = (order, livePriceStr) => {
  if (!order || order.status !== 'OPEN' || !order.targetPrice) {
    return false;
  }

  const live = new Decimal(String(livePriceStr));
  const target = tradeService.toDec(order.targetPrice);

  if (order.orderType === 'LIMIT') {
    return order.side === 'BUY' ? live.lte(target) : live.gte(target);
  }

  if (order.orderType === 'STOP_LOSS') {
    return order.side === 'BUY' ? live.gte(target) : live.lte(target);
  }

  if (order.orderType === 'TAKE_PROFIT') {
    return order.side === 'BUY' ? live.lte(target) : live.gte(target);
  }

  return false;
};

const settleBuyLockedFunds = async (
  userId,
  reservedTotalStr,
  actualTotalStr,
  session
) => {
  const reserved = new Decimal(reservedTotalStr);
  const actual = new Decimal(actualTotalStr);
  const reservedDec128 = toDecimal128(reserved.toFixed());
  const negReservedDec128 = toDecimal128(reserved.neg().toFixed());

  if (actual.lte(reserved)) {
    const surplus = reserved.minus(actual).toDecimalPlaces(8, Decimal.ROUND_HALF_UP);
    const incFields = surplus.gt(0)
      ? {
          lockedBalance: negReservedDec128,
          balance: toDecimal128(surplus.toFixed()),
        }
      : { lockedBalance: negReservedDec128 };

    const updated = await Wallet.findOneAndUpdate(
      { userId, lockedBalance: { $gte: reservedDec128 } },
      { $inc: incFields },
      { session, returnDocument: 'after' }
    );

    if (!updated) {
      throw new AppError(
        'Insufficient locked balance to settle buy order.',
        400,
        'INSUFFICIENT_LOCKED_FUNDS'
      );
    }
    return updated;
  }

  // Slippage above reserved targetPrice (e.g. STOP_LOSS BUY breakout)
  const extraCost = actual.minus(reserved).toDecimalPlaces(8, Decimal.ROUND_HALF_UP);
  const extraDec128 = toDecimal128(extraCost.toFixed());
  const negExtraDec128 = toDecimal128(extraCost.neg().toFixed());

  const updated = await Wallet.findOneAndUpdate(
    {
      userId,
      lockedBalance: { $gte: reservedDec128 },
      balance: { $gte: extraDec128 },
    },
    {
      $inc: {
        lockedBalance: negReservedDec128,
        balance: negExtraDec128,
      },
    },
    { session, returnDocument: 'after' }
  );

  if (!updated) {
    throw new AppError(
      'Insufficient available balance to cover buy slippage.',
      400,
      'INSUFFICIENT_FUNDS'
    );
  }

  return updated;
};

const rejectOpenOrder = async (order, reason) => {
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const rejected = await Order.findOneAndUpdate(
        { _id: order._id, status: 'OPEN' },
        { $set: { status: 'REJECTED', rejectionReason: reason } },
        { session, returnDocument: 'after' }
      );

      if (!rejected) return;

      if (rejected.side === 'BUY' && rejected.targetPrice) {
        const refundAmount = tradeService.computeTotal(
          decimalToString(rejected.targetPrice),
          decimalToString(rejected.quantity)
        );
        await tradeService.creditWallet(rejected.userId, refundAmount, {
          fromLocked: true,
          session,
        });
      }
    });
  } finally {
    await session.endSession();
  }
};

/**
 * Executes a single triggered OPEN order atomically inside an ACID transaction.
 */
const executeTriggeredOrder = async (order, livePriceStr) => {
  const qtyStr = decimalToString(order.quantity);
  const targetStr = decimalToString(order.targetPrice);
  const actualTotal = tradeService.computeTotal(livePriceStr, qtyStr);
  const reservedTotal = tradeService.computeTotal(targetStr, qtyStr);

  const session = await mongoose.startSession();
  let filledOrder = null;

  try {
    await session.withTransaction(async () => {
      const filledAt = new Date();
      const claimed = await Order.findOneAndUpdate(
        { _id: order._id, status: 'OPEN' },
        {
          $set: {
            status: 'FILLED',
            filledPrice: livePriceStr,
            filledAt,
          },
        },
        { session, returnDocument: 'after' }
      );

      if (!claimed) {
        return;
      }

      if (claimed.side === 'BUY') {
        await settleBuyLockedFunds(
          claimed.userId,
          reservedTotal,
          actualTotal,
          session
        );
        await tradeService.upsertAssetOnBuy(
          claimed.userId,
          claimed.symbol,
          qtyStr,
          actualTotal,
          session
        );
      } else {
        await tradeService.debitAssetOnSell(
          claimed.userId,
          claimed.symbol,
          qtyStr,
          session
        );
        await tradeService.creditWallet(claimed.userId, actualTotal, { session });
      }

      await Transaction.create(
        [
          {
            userId: claimed.userId,
            orderId: claimed._id,
            symbol: claimed.symbol,
            side: claimed.side,
            price: livePriceStr,
            quantity: qtyStr,
            totalAmount: actualTotal,
            idempotencyKey: `matcher:${claimed._id.toString()}`,
          },
        ],
        { session }
      );

      filledOrder = claimed;
    });
  } catch (err) {
    if (err instanceof AppError && err.statusCode === 400) {
      await rejectOpenOrder(order, err.message);
      logger.warn(
        { orderId: order._id.toString(), reason: err.message },
        'Triggered order marked REJECTED'
      );
      return { status: 'REJECTED', orderId: order._id.toString(), reason: err.message };
    }
    throw err;
  } finally {
    await session.endSession();
  }

  if (!filledOrder) {
    return { status: 'SKIPPED', orderId: order._id.toString() };
  }

  await enqueuePostTradeJob({
    orderId: filledOrder._id.toString(),
    userId: filledOrder.userId.toString(),
    symbol: filledOrder.symbol,
    side: filledOrder.side,
    orderType: filledOrder.orderType,
    price: livePriceStr,
    quantity: qtyStr,
    totalAmount: actualTotal,
    filledAt: filledOrder.filledAt.toISOString(),
  });

  logger.info(
    {
      orderId: filledOrder._id.toString(),
      symbol: filledOrder.symbol,
      side: filledOrder.side,
      orderType: filledOrder.orderType,
      filledPrice: livePriceStr,
    },
    'Triggered order filled cleanly'
  );

  return { status: 'FILLED', orderId: filledOrder._id.toString() };
};

/**
 * Checks all OPEN orders for a given live price tick and settles triggered ones sequentially.
 */
const matchOpenOrdersForTick = async (tick) => {
  if (!tick || !tick.symbol || !tick.price) {
    return { symbol: tick?.symbol || null, filledCount: 0, rejectedCount: 0 };
  }

  const openOrders = await Order.find({
    symbol: tick.symbol,
    status: 'OPEN',
  });

  let filledCount = 0;
  let rejectedCount = 0;

  for (const order of openOrders) {
    if (!shouldTriggerOrder(order, tick.price)) {
      continue;
    }

    try {
      const outcome = await executeTriggeredOrder(order, tick.price);
      if (outcome.status === 'FILLED') filledCount += 1;
      if (outcome.status === 'REJECTED') rejectedCount += 1;
    } catch (err) {
      logger.error(
        { err, orderId: order._id.toString(), symbol: tick.symbol },
        'Unexpected error matching triggered order'
      );
    }
  }

  return { symbol: tick.symbol, filledCount, rejectedCount };
};

const matchOpenOrdersForTicks = async (ticks = []) => {
  if (!Array.isArray(ticks) || ticks.length === 0) {
    return { checkedSymbols: 0, filledCount: 0, rejectedCount: 0 };
  }

  const results = await Promise.allSettled(
    ticks.map((tick) => matchOpenOrdersForTick(tick))
  );

  let filledCount = 0;
  let rejectedCount = 0;

  for (const res of results) {
    if (res.status === 'fulfilled') {
      filledCount += res.value.filledCount;
      rejectedCount += res.value.rejectedCount;
    }
  }

  return {
    checkedSymbols: ticks.length,
    filledCount,
    rejectedCount,
  };
};

module.exports = {
  shouldTriggerOrder,
  executeTriggeredOrder,
  matchOpenOrdersForTick,
  matchOpenOrdersForTicks,
};
