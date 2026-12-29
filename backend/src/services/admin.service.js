const mongoose = require('mongoose');
const pino = require('pino');

const env = require('../config/env');
const { getDBStatus } = require('../config/db');
const { getRedisStatus } = require('../config/redis');
const {
  User,
  Wallet,
  Asset,
  Order,
  Transaction,
  Strategy,
  toDecimal128,
} = require('../models');
const pricingService = require('./pricing.service');
const { getPostTradeQueueStats } = require('../workers/postTrade.worker');
const { INITIAL_CAPITAL } = require('./portfolio.service');
const { AppError } = require('../middlewares/error.middleware');

const logger = pino({
  name: 'admin-service',
  level: env.LOG_LEVEL,
});

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Lists users with their wallet balances (never exposes passwordHash).
 */
const listUsersWithWallets = async ({
  page = 1,
  limit = 20,
  role,
  search,
} = {}) => {
  const filter = {};
  if (role) filter.role = role;
  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: safeRegex }, { email: safeRegex }];
  }

  const skip = (page - 1) * limit;

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  const userIds = users.map((u) => u._id);
  const wallets = userIds.length
    ? await Wallet.find({ userId: { $in: userIds } })
    : [];

  const walletByUser = new Map();
  for (const w of wallets) {
    walletByUser.set(String(w.userId), w.toJSON());
  }

  const items = users.map((u) => ({
    ...u.toJSON(),
    wallet: walletByUser.get(String(u._id)) || null,
  }));

  return {
    users: items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

/**
 * Returns live platform-wide operational, order, and infrastructure health stats.
 */
const getPlatformStats = async () => {
  const [
    totalUsers,
    adminUsers,
    openOrders,
    filledOrders,
    cancelledOrders,
    rejectedOrders,
    totalTransactions,
    activeStrategies,
    queueStats,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'admin' }),
    Order.countDocuments({ status: 'OPEN' }),
    Order.countDocuments({ status: 'FILLED' }),
    Order.countDocuments({ status: 'CANCELLED' }),
    Order.countDocuments({ status: 'REJECTED' }),
    Transaction.countDocuments(),
    Strategy.countDocuments({ isActive: true }),
    getPostTradeQueueStats(),
  ]);

  return {
    users: {
      total: totalUsers,
      traders: Math.max(0, totalUsers - adminUsers),
      admins: adminUsers,
    },
    orders: {
      open: openOrders,
      filled: filledOrders,
      cancelled: cancelledOrders,
      rejected: rejectedOrders,
      total: openOrders + filledOrders + cancelledOrders + rejectedOrders,
    },
    transactions: {
      total: totalTransactions,
    },
    strategies: {
      active: activeStrategies,
    },
    infrastructure: {
      mongodb: getDBStatus(),
      redis: getRedisStatus(),
      circuitBreakers: pricingService.getCircuitBreakerStates(),
      postTradeQueue: queueStats,
    },
  };
};

/**
 * Fairly resets a trader's paper-trading account inside an ACID transaction:
 * sets balance back to INR 1,00,000, unlocks funds, cancels OPEN orders,
 * and clears Asset holdings while preserving the immutable Transaction ledger.
 */
const resetUserPaperAccount = async (targetUserId, actingAdminId) => {
  const targetUser = await User.findById(targetUserId);
  if (!targetUser) {
    throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  }

  if (targetUser.role === 'admin') {
    throw new AppError(
      'Admin accounts cannot be paper-reset.',
      400,
      'CANNOT_RESET_ADMIN'
    );
  }

  const session = await mongoose.startSession();
  let updatedWallet;
  let cancelledOpenOrders = 0;
  let clearedAssetHoldings = 0;

  try {
    await session.withTransaction(async () => {
      updatedWallet = await Wallet.findOneAndUpdate(
        { userId: targetUser._id },
        {
          $set: {
            balance: toDecimal128(INITIAL_CAPITAL),
            lockedBalance: toDecimal128('0.00'),
          },
        },
        { session, returnDocument: 'after' }
      );

      if (!updatedWallet) {
        throw new AppError('User wallet not found.', 404, 'WALLET_NOT_FOUND');
      }

      const orderRes = await Order.updateMany(
        { userId: targetUser._id, status: 'OPEN' },
        {
          $set: {
            status: 'CANCELLED',
            rejectionReason: 'Cancelled during admin account reset',
          },
        },
        { session }
      );
      cancelledOpenOrders = orderRes?.modifiedCount || 0;

      const assetRes = await Asset.deleteMany(
        { userId: targetUser._id },
        { session }
      );
      clearedAssetHoldings = assetRes?.deletedCount || 0;
    });
  } finally {
    await session.endSession();
  }

  logger.info(
    {
      adminId: String(actingAdminId),
      targetUserId: String(targetUser._id),
      cancelledOpenOrders,
      clearedAssetHoldings,
    },
    'Admin fairly reset trader paper account'
  );

  return {
    user: targetUser.toJSON(),
    wallet: updatedWallet.toJSON(),
    resetSummary: {
      cancelledOpenOrders,
      clearedAssetHoldings,
      newBalance: updatedWallet.toJSON().balance,
    },
  };
};

module.exports = {
  listUsersWithWallets,
  getPlatformStats,
  resetUserPaperAccount,
};
