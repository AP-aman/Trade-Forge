const Decimal = require('decimal.js');

const redisConfig = require('../config/redis');
const { User, Wallet, Asset, Transaction, decimalToString } = require('../models');
const pricingService = require('./pricing.service');
const { NOTIFICATION_KEY_PREFIX } = require('../workers/postTrade.worker');
const { AppError } = require('../middlewares/error.middleware');

const INITIAL_CAPITAL = '100000.00';

const toDec = (value) =>
  new Decimal(value !== null && value !== undefined ? decimalToString(value) : '0');

/**
 * Computes realized P&L from chronological immutable ledger transactions
 * using weighted-average cost basis strictly with Decimal.
 */
const computeRealizedPnL = (transactions = []) => {
  const positions = new Map();
  const realizedBySymbol = new Map();
  let totalRealizedPnL = new Decimal(0);

  const sorted = [...transactions].sort(
    (a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0)
  );

  for (const tx of sorted) {
    const symbol = tx.symbol;
    const price = toDec(tx.price);
    const qty = toDec(tx.quantity);
    const total = toDec(tx.totalAmount);

    const state = positions.get(symbol) || {
      qty: new Decimal(0),
      avgCost: new Decimal(0),
    };

    if (tx.side === 'BUY') {
      const newQty = state.qty.plus(qty);
      const newAvgCost = newQty.gt(0)
        ? state.qty.mul(state.avgCost).plus(total).div(newQty)
        : new Decimal(0);
      positions.set(symbol, { qty: newQty, avgCost: newAvgCost });
    } else if (tx.side === 'SELL') {
      const matchedQty = Decimal.min(qty, state.qty);
      if (matchedQty.gt(0)) {
        const pnl = price.minus(state.avgCost).mul(matchedQty);
        totalRealizedPnL = totalRealizedPnL.plus(pnl);
        realizedBySymbol.set(
          symbol,
          (realizedBySymbol.get(symbol) || new Decimal(0)).plus(pnl)
        );
        const remainingQty = state.qty.minus(matchedQty);
        positions.set(symbol, {
          qty: remainingQty,
          avgCost: remainingQty.gt(0) ? state.avgCost : new Decimal(0),
        });
      }
    }
  }

  return { totalRealizedPnL, realizedBySymbol };
};

const buildPriceMap = async () => {
  const ticks = await pricingService.getAllCachedPrices();
  const priceMap = new Map();
  for (const tick of ticks) {
    priceMap.set(tick.symbol, tick);
  }
  return priceMap;
};

/**
 * Computes full portfolio analytics (Net Worth, Cash, Holdings, Realized & Unrealized P&L, ROI%).
 */
const getPortfolioSummary = async (userId) => {
  const [wallet, assets, transactions, priceMap] = await Promise.all([
    Wallet.findOne({ userId }),
    Asset.find({ userId }),
    Transaction.find({ userId }).sort({ createdAt: 1 }),
    buildPriceMap(),
  ]);

  if (!wallet) {
    throw new AppError('User wallet not found.', 404, 'WALLET_NOT_FOUND');
  }

  const availableBalance = toDec(wallet.balance);
  const lockedBalance = toDec(wallet.lockedBalance);
  const totalCash = availableBalance.plus(lockedBalance);

  const { totalRealizedPnL, realizedBySymbol } = computeRealizedPnL(transactions);

  let totalInvested = new Decimal(0);
  let totalHoldingsValue = new Decimal(0);

  const rawHoldings = [];

  for (const asset of assets) {
    const qty = toDec(asset.quantity);
    if (qty.lte(0)) continue;

    const avgBuy = toDec(asset.avgBuyPrice);
    const tick = priceMap.get(asset.symbol);
    const meta = pricingService.ASSET_CATALOG[asset.symbol];
    const livePrice = tick
      ? new Decimal(tick.price)
      : new Decimal(meta?.basePrice || avgBuy);

    const investedValue = qty.mul(avgBuy);
    const currentValue = qty.mul(livePrice);
    const unrealizedPnL = currentValue.minus(investedValue);
    const unrealizedPnLPercent = investedValue.gt(0)
      ? unrealizedPnL.div(investedValue).mul(100)
      : new Decimal(0);

    totalInvested = totalInvested.plus(investedValue);
    totalHoldingsValue = totalHoldingsValue.plus(currentValue);

    rawHoldings.push({
      symbol: asset.symbol,
      name: tick?.name || meta?.name || asset.symbol,
      quoteCurrency: tick?.quoteCurrency || meta?.quoteCurrency || wallet.currency,
      isSimulated: tick ? Boolean(tick.isSimulated) : true,
      quantity: qty.toFixed(),
      avgBuyPrice: avgBuy.toFixed(),
      livePrice: livePrice.toFixed(2),
      investedValue,
      currentValue,
      unrealizedPnL,
      unrealizedPnLPercent,
      realizedPnL: realizedBySymbol.get(asset.symbol) || new Decimal(0),
    });
  }

  const totalUnrealizedPnL = totalHoldingsValue.minus(totalInvested);
  const totalPnL = totalUnrealizedPnL.plus(totalRealizedPnL);
  const totalNetWorth = totalCash.plus(totalHoldingsValue);
  const roiPercent = totalNetWorth
    .minus(INITIAL_CAPITAL)
    .div(INITIAL_CAPITAL)
    .mul(100);

  const holdings = rawHoldings.map((h) => {
    const allocationPercent = totalNetWorth.gt(0)
      ? h.currentValue.div(totalNetWorth).mul(100)
      : new Decimal(0);

    return {
      symbol: h.symbol,
      name: h.name,
      quoteCurrency: h.quoteCurrency,
      isSimulated: h.isSimulated,
      quantity: h.quantity,
      avgBuyPrice: h.avgBuyPrice,
      livePrice: h.livePrice,
      investedValue: h.investedValue.toFixed(2),
      currentValue: h.currentValue.toFixed(2),
      unrealizedPnL: h.unrealizedPnL.toFixed(2),
      unrealizedPnLPercent: h.unrealizedPnLPercent.toFixed(2),
      realizedPnL: h.realizedPnL.toFixed(2),
      allocationPercent: allocationPercent.toFixed(2),
    };
  });

  const cashAllocationPercent = totalNetWorth.gt(0)
    ? totalCash.div(totalNetWorth).mul(100)
    : new Decimal(0);

  return {
    currency: wallet.currency,
    initialCapital: INITIAL_CAPITAL,
    cash: {
      availableBalance: availableBalance.toFixed(2),
      lockedBalance: lockedBalance.toFixed(2),
      totalCash: totalCash.toFixed(2),
      allocationPercent: cashAllocationPercent.toFixed(2),
    },
    summary: {
      totalNetWorth: totalNetWorth.toFixed(2),
      totalInvested: totalInvested.toFixed(2),
      totalHoldingsValue: totalHoldingsValue.toFixed(2),
      totalUnrealizedPnL: totalUnrealizedPnL.toFixed(2),
      totalRealizedPnL: totalRealizedPnL.toFixed(2),
      totalPnL: totalPnL.toFixed(2),
      roiPercent: roiPercent.toFixed(2),
      totalTrades: transactions.length,
    },
    holdings,
  };
};

/**
 * Returns paginated immutable transaction history (newest first).
 */
const getTransactionHistory = async (
  userId,
  { page = 1, limit = 20, symbol, side } = {}
) => {
  const filter = { userId };
  if (symbol) filter.symbol = symbol;
  if (side) filter.side = side;

  const skip = (page - 1) * limit;

  const [transactions, total] = await Promise.all([
    Transaction.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Transaction.countDocuments(filter),
  ]);

  return {
    transactions: transactions.map((tx) => tx.toJSON()),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

/**
 * Computes public ROI-ranked trader leaderboard without leaking emails or private credentials.
 */
const getLeaderboard = async (limit = 20) => {
  const [users, wallets, assets, transactions, priceMap] = await Promise.all([
    User.find({}, 'name role createdAt'),
    Wallet.find({}),
    Asset.find({}),
    Transaction.find({}, 'userId totalAmount'),
    buildPriceMap(),
  ]);

  const walletByUser = new Map();
  for (const w of wallets) {
    walletByUser.set(String(w.userId), w);
  }

  const assetsByUser = new Map();
  for (const a of assets) {
    const uid = String(a.userId);
    if (!assetsByUser.has(uid)) assetsByUser.set(uid, []);
    assetsByUser.get(uid).push(a);
  }

  const statsByUser = new Map();
  for (const tx of transactions) {
    const uid = String(tx.userId);
    const cur = statsByUser.get(uid) || { count: 0, volume: new Decimal(0) };
    cur.count += 1;
    cur.volume = cur.volume.plus(toDec(tx.totalAmount));
    statsByUser.set(uid, cur);
  }

  const entries = [];

  for (const user of users) {
    const uid = String(user._id);
    const wallet = walletByUser.get(uid);
    if (!wallet) continue;

    let netWorth = toDec(wallet.balance).plus(toDec(wallet.lockedBalance));
    const userAssets = assetsByUser.get(uid) || [];

    for (const asset of userAssets) {
      const qty = toDec(asset.quantity);
      if (qty.lte(0)) continue;
      const tick = priceMap.get(asset.symbol);
      const livePrice = tick
        ? new Decimal(tick.price)
        : toDec(asset.avgBuyPrice);
      netWorth = netWorth.plus(qty.mul(livePrice));
    }

    const roi = netWorth.minus(INITIAL_CAPITAL).div(INITIAL_CAPITAL).mul(100);
    const txStats = statsByUser.get(uid) || { count: 0, volume: new Decimal(0) };

    entries.push({
      userId: uid,
      name: user.name,
      _roiDecimal: roi,
      _netWorthDecimal: netWorth,
      totalNetWorth: netWorth.toFixed(2),
      roiPercent: roi.toFixed(2),
      totalTrades: txStats.count,
      totalVolume: txStats.volume.toFixed(2),
    });
  }

  entries.sort((a, b) => {
    const roiDiff = b._roiDecimal.comparedTo(a._roiDecimal);
    if (roiDiff !== 0) return roiDiff;
    const nwDiff = b._netWorthDecimal.comparedTo(a._netWorthDecimal);
    if (nwDiff !== 0) return nwDiff;
    return b.totalTrades - a.totalTrades;
  });

  const leaderboard = entries.slice(0, limit).map((entry, idx) => ({
    rank: idx + 1,
    userId: entry.userId,
    name: entry.name,
    totalNetWorth: entry.totalNetWorth,
    roiPercent: entry.roiPercent,
    totalTrades: entry.totalTrades,
    totalVolume: entry.totalVolume,
  }));

  return {
    initialCapital: INITIAL_CAPITAL,
    leaderboard,
  };
};

/**
 * Fetches recent trade fill notifications pushed to Redis by the BullMQ post-trade worker.
 */
const getUserNotifications = async (userId) => {
  const key = `${NOTIFICATION_KEY_PREFIX}${String(userId)}`;
  const rawList = await redisConfig.redis.lrange(key, 0, 19);

  const notifications = rawList
    .map((item) => {
      try {
        return JSON.parse(item);
      } catch {
        return null;
      }
    })
    .filter(Boolean);

  return { notifications };
};

module.exports = {
  INITIAL_CAPITAL,
  computeRealizedPnL,
  getPortfolioSummary,
  getTransactionHistory,
  getLeaderboard,
  getUserNotifications,
};
