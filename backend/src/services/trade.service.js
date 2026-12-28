const mongoose = require('mongoose');
const Decimal = require('decimal.js');

const {
  Wallet,
  Asset,
  Order,
  Transaction,
  toDecimal128,
  decimalToString,
} = require('../models');
const pricingService = require('./pricing.service');
const { enqueuePostTradeJob } = require('../workers/postTrade.worker');
const { AppError } = require('../middlewares/error.middleware');

const toDec = (value) =>
  new Decimal(value !== null && value !== undefined ? decimalToString(value) : '0');

const computeTotal = (priceStr, qtyStr) =>
  new Decimal(priceStr)
    .mul(new Decimal(qtyStr))
    .toDecimalPlaces(8, Decimal.ROUND_HALF_UP)
    .toFixed();

const reserveOrDebitWallet = async (
  userId,
  amountStr,
  { moveToLocked = false, session }
) => {
  const positive = toDecimal128(amountStr);
  const negative = toDecimal128(new Decimal(amountStr).neg().toFixed());

  const incFields = moveToLocked
    ? { balance: negative, lockedBalance: positive }
    : { balance: negative };

  const updated = await Wallet.findOneAndUpdate(
    { userId, balance: { $gte: positive } },
    { $inc: incFields },
    { session, returnDocument: 'after' }
  );

  if (!updated) {
    throw new AppError(
      'Wallet balance is lower than required order total.',
      400,
      'INSUFFICIENT_FUNDS'
    );
  }

  return updated;
};

const creditWallet = async (
  userId,
  amountStr,
  { fromLocked = false, session }
) => {
  const positive = toDecimal128(amountStr);
  const negative = toDecimal128(new Decimal(amountStr).neg().toFixed());

  const filter = fromLocked
    ? { userId, lockedBalance: { $gte: positive } }
    : { userId };

  const incFields = fromLocked
    ? { balance: positive, lockedBalance: negative }
    : { balance: positive };

  const updated = await Wallet.findOneAndUpdate(
    filter,
    { $inc: incFields },
    { session, returnDocument: 'after' }
  );

  if (!updated) {
    throw new AppError(
      fromLocked
        ? 'Insufficient locked balance for refund.'
        : 'User wallet not found.',
      fromLocked ? 400 : 500,
      fromLocked ? 'INSUFFICIENT_LOCKED_FUNDS' : 'WALLET_NOT_FOUND'
    );
  }

  return updated;
};

const upsertAssetOnBuy = async (
  userId,
  symbol,
  qtyStr,
  totalAmountStr,
  session
) => {
  const existing = await Asset.findOne({ userId, symbol }).session(session);
  const buyQty = new Decimal(qtyStr);
  const buyTotal = new Decimal(totalAmountStr);

  if (existing) {
    const oldQty = toDec(existing.quantity);
    const oldAvg = toDec(existing.avgBuyPrice);
    const newQty = oldQty.plus(buyQty);
    const newAvg = oldQty
      .mul(oldAvg)
      .plus(buyTotal)
      .div(newQty)
      .toDecimalPlaces(8, Decimal.ROUND_HALF_UP);

    existing.quantity = newQty.toFixed();
    existing.avgBuyPrice = newAvg.toFixed();
    await existing.save({ session });
    return existing;
  }

  const unitPrice = buyTotal
    .div(buyQty)
    .toDecimalPlaces(8, Decimal.ROUND_HALF_UP)
    .toFixed();

  const [created] = await Asset.create(
    [
      {
        userId,
        symbol,
        quantity: buyQty.toFixed(),
        avgBuyPrice: unitPrice,
      },
    ],
    { session }
  );

  return created;
};

const debitAssetOnSell = async (userId, symbol, qtyStr, session) => {
  const positive = toDecimal128(qtyStr);
  const negative = toDecimal128(new Decimal(qtyStr).neg().toFixed());

  const updated = await Asset.findOneAndUpdate(
    { userId, symbol, quantity: { $gte: positive } },
    { $inc: { quantity: negative } },
    { session, returnDocument: 'after' }
  );

  if (!updated) {
    throw new AppError(
      'Insufficient asset holdings to execute sell order.',
      400,
      'INSUFFICIENT_HOLDINGS'
    );
  }

  return updated;
};

/**
 * Executes a MARKET trade immediately or queues an OPEN LIMIT/STOP_LOSS/TAKE_PROFIT order
 * inside a single MongoDB ACID session.withTransaction() block.
 */
const placeTrade = async ({
  userId,
  symbol,
  side,
  orderType = 'MARKET',
  quantity,
  targetPrice,
  idempotencyKey,
}) => {
  pricingService.getAssetMeta(symbol);

  if (orderType === 'MARKET') {
    const tick = await pricingService.getCachedPrice(symbol);
    const executionPrice = tick.price;
    const totalAmount = computeTotal(executionPrice, quantity);

    const session = await mongoose.startSession();
    let orderDoc;
    let transactionDoc;
    let walletDoc;
    let assetDoc;

    try {
      await session.withTransaction(async () => {
        if (side === 'BUY') {
          walletDoc = await reserveOrDebitWallet(userId, totalAmount, {
            moveToLocked: false,
            session,
          });
          assetDoc = await upsertAssetOnBuy(
            userId,
            symbol,
            quantity,
            totalAmount,
            session
          );
        } else {
          assetDoc = await debitAssetOnSell(userId, symbol, quantity, session);
          walletDoc = await creditWallet(userId, totalAmount, { session });
        }

        const [createdOrder] = await Order.create(
          [
            {
              userId,
              symbol,
              side,
              orderType: 'MARKET',
              filledPrice: executionPrice,
              quantity,
              status: 'FILLED',
              filledAt: new Date(),
            },
          ],
          { session }
        );

        const [createdTx] = await Transaction.create(
          [
            {
              userId,
              orderId: createdOrder._id,
              symbol,
              side,
              price: executionPrice,
              quantity,
              totalAmount,
              idempotencyKey,
            },
          ],
          { session }
        );

        orderDoc = createdOrder;
        transactionDoc = createdTx;
      });
    } finally {
      await session.endSession();
    }

    await enqueuePostTradeJob({
      orderId: orderDoc._id.toString(),
      userId: userId.toString(),
      symbol,
      side,
      orderType: 'MARKET',
      price: executionPrice,
      quantity,
      totalAmount,
      filledAt: orderDoc.filledAt.toISOString(),
    });

    return {
      order: orderDoc.toJSON(),
      transaction: transactionDoc.toJSON(),
      wallet: walletDoc.toJSON(),
      asset: assetDoc.toJSON(),
      marketSnapshot: {
        symbol: tick.symbol,
        price: tick.price,
        isSimulated: tick.isSimulated,
        source: tick.source,
      },
    };
  }

  // Non-market orders (LIMIT, STOP_LOSS, TAKE_PROFIT) queue as OPEN
  const reservedAmount = computeTotal(targetPrice, quantity);
  const session = await mongoose.startSession();
  let orderDoc;
  let walletDoc;

  try {
    await session.withTransaction(async () => {
      if (side === 'BUY') {
        walletDoc = await reserveOrDebitWallet(userId, reservedAmount, {
          moveToLocked: true,
          session,
        });
      } else {
        const holding = await Asset.findOne({ userId, symbol }).session(session);
        if (!holding || toDec(holding.quantity).lt(new Decimal(quantity))) {
          throw new AppError(
            'Insufficient asset holdings for this sell order.',
            400,
            'INSUFFICIENT_HOLDINGS'
          );
        }
        walletDoc = await Wallet.findOne({ userId }).session(session);
      }

      const [createdOrder] = await Order.create(
        [
          {
            userId,
            symbol,
            side,
            orderType,
            targetPrice,
            quantity,
            status: 'OPEN',
          },
        ],
        { session }
      );

      orderDoc = createdOrder;
    });
  } finally {
    await session.endSession();
  }

  return {
    order: orderDoc.toJSON(),
    transaction: null,
    wallet: walletDoc ? walletDoc.toJSON() : null,
  };
};

/**
 * Lists the authenticated user's orders, newest first.
 */
const getUserOrders = async (
  userId,
  { status, symbol, page = 1, limit = 20 } = {}
) => {
  const filter = { userId };
  if (status) filter.status = status;
  if (symbol) filter.symbol = symbol;

  const skip = (page - 1) * limit;

  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);

  return {
    orders: orders.map((order) => order.toJSON()),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

/**
 * Cancels an OPEN order inside an ACID transaction and refunds any locked BUY funds.
 */
const cancelOrder = async (userId, orderId) => {
  const session = await mongoose.startSession();
  let cancelledOrder;
  let walletDoc;

  try {
    await session.withTransaction(async () => {
      const existing = await Order.findOne({ _id: orderId, userId }).session(
        session
      );
      if (!existing) {
        throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
      }

      cancelledOrder = await Order.findOneAndUpdate(
        { _id: orderId, userId, status: 'OPEN' },
        { $set: { status: 'CANCELLED' } },
        { session, returnDocument: 'after' }
      );

      if (!cancelledOrder) {
        throw new AppError(
          'Only OPEN orders can be cancelled.',
          400,
          'ORDER_NOT_CANCELLABLE'
        );
      }

      if (cancelledOrder.side === 'BUY' && cancelledOrder.targetPrice) {
        const refundAmount = computeTotal(
          decimalToString(cancelledOrder.targetPrice),
          decimalToString(cancelledOrder.quantity)
        );
        walletDoc = await creditWallet(userId, refundAmount, {
          fromLocked: true,
          session,
        });
      } else {
        walletDoc = await Wallet.findOne({ userId }).session(session);
      }
    });
  } finally {
    await session.endSession();
  }

  return {
    order: cancelledOrder.toJSON(),
    wallet: walletDoc ? walletDoc.toJSON() : null,
  };
};

module.exports = {
  toDec,
  computeTotal,
  reserveOrDebitWallet,
  creditWallet,
  upsertAssetOnBuy,
  debitAssetOnSell,
  placeTrade,
  getUserOrders,
  cancelOrder,
};
