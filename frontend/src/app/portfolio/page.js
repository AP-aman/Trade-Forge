'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Decimal from 'decimal.js';
import { AlertTriangle, Award, Calendar, RefreshCw } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { createIdempotencyKey, portfolioApi, tradeApi } from '@/lib/api';
import { AnimatedChartIcon, AnimatedWalletIcon } from '@/components/AnimatedIcons';
import ConfirmModal from '@/components/ConfirmModal';
import PageSkeleton from '@/components/PageSkeleton';
import {
  formatDateTime,
  formatMoney,
  formatPercent,
  formatPrice,
  isNegative,
  isPositive,
} from '@/lib/format';

const SYMBOLS = ['', 'BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'RELIANCE', 'TCS', 'INFY'];

export default function PortfolioPage() {
  const router = useRouter();
  const { isAuthenticated, loading: authLoading, updateWallet } = useAuth();
  const [portfolio, setPortfolio] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [leaderboard, setLeaderboard] = useState([]);
  const [symbolFilter, setSymbolFilter] = useState('');
  const [sideFilter, setSideFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [pendingExit, setPendingExit] = useState(null);
  const [exiting, setExiting] = useState(false);
  const [actionBanner, setActionBanner] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const lbPromise = portfolioApi.getLeaderboard(15);

      if (isAuthenticated) {
        const [summaryData, txData, lbData] = await Promise.all([
          portfolioApi.getSummary(),
          portfolioApi.getTransactions({
            page,
            limit: 10,
            ...(symbolFilter ? { symbol: symbolFilter } : {}),
            ...(sideFilter ? { side: sideFilter } : {}),
          }),
          lbPromise,
        ]);
        setPortfolio(summaryData);
        setTransactions(txData.transactions || []);
        setPagination(txData.pagination || { page: 1, totalPages: 1, total: 0 });
        setLeaderboard(lbData.leaderboard || []);
      } else {
        const lbData = await lbPromise;
        setLeaderboard(lbData.leaderboard || []);
      }
    } catch (err) {
      setError(err.message || 'Could not load portfolio data. Please retry.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, page, symbolFilter, sideFilter]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace('/login');
      return;
    }
    if (!authLoading && isAuthenticated) {
      loadData();
    }
  }, [authLoading, isAuthenticated, loadData, router]);

  const dailyActivity = useMemo(() => {
    const byDay = new Map();
    for (const tx of transactions) {
      if (!tx.createdAt) continue;
      const dayKey = new Date(tx.createdAt).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
      });
      const entry = byDay.get(dayKey) || { day: dayKey, buys: 0, sells: 0, total: 0 };
      if (tx.side === 'BUY') entry.buys += 1;
      else entry.sells += 1;
      entry.total += 1;
      byDay.set(dayKey, entry);
    }
    return Array.from(byDay.values()).slice(0, 7);
  }, [transactions]);

  if (authLoading) {
    return <PageSkeleton variant="portfolio" />;
  }

  if (!isAuthenticated) {
    return null;
  }

  const handleConfirmQuickExit = async () => {
    if (!pendingExit) return;
    setExiting(true);
    setActionBanner(null);
    try {
      const qtyDec = new Decimal(String(pendingExit.quantity))
        .mul(pendingExit.fraction)
        .toDecimalPlaces(6, Decimal.ROUND_DOWN);
      if (qtyDec.lte(0)) {
        setActionBanner({ type: 'error', message: 'Calculated exit quantity is 0.' });
        setPendingExit(null);
        return;
      }

      const data = await tradeApi.placeTrade(
        {
          symbol: pendingExit.symbol,
          side: 'SELL',
          orderType: 'MARKET',
          quantity: qtyDec.toFixed(),
        },
        createIdempotencyKey()
      );

      if (data?.wallet) updateWallet(data.wallet);
      setActionBanner({
        type: 'success',
        message: `Sold ${qtyDec.toFixed()} ${pendingExit.symbol} @ ${formatPrice(data.order?.filledPrice || pendingExit.livePrice)}.`,
      });
      setPendingExit(null);
      await loadData();
    } catch (err) {
      setActionBanner({
        type: 'error',
        message: err.message || 'Quick position exit failed.',
      });
      setPendingExit(null);
    } finally {
      setExiting(false);
    }
  };

  const pnlColor = (val) =>
    isPositive(val)
      ? 'text-emerald-400'
      : isNegative(val)
        ? 'text-rose-400'
        : 'text-slate-300';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">Portfolio &amp; Holdings</h1>
          <p className="text-xs text-slate-400">
            Live portfolio valuation, holdings, trade history &amp; rankings
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#2a2c30] bg-[#181a1d] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-emerald-500/40"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-300"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="rounded-lg border border-rose-400/40 bg-[#08090a] px-3 py-1 font-semibold text-white transition hover:border-rose-300"
          >
            Retry
          </button>
        </div>
      )}

      {actionBanner && (
        <div
          role="status"
          aria-live="polite"
          className={`rounded-xl border px-4 py-2.5 text-xs ${
            actionBanner.type === 'success'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
          }`}
        >
          {actionBanner.message}
        </div>
      )}

      {!portfolio && loading ? (
        <PageSkeleton variant="portfolio" />
      ) : portfolio ? (
        <>
          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="tf-card p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Total Net Worth</span>
                <AnimatedChartIcon className="h-4 w-4 text-[#5ef316]" />
              </div>
              <p className="tabular-nums mt-2 text-2xl font-bold text-white">
                {formatMoney(portfolio.summary.totalNetWorth, portfolio.currency)}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                Initial Capital: {formatMoney(portfolio.initialCapital, portfolio.currency)}
              </p>
            </div>

            <div className="tf-card p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Available Cash</span>
                <AnimatedWalletIcon className="h-4 w-4 text-[#5ef316]" />
              </div>
              <p className="tabular-nums mt-2 text-2xl font-bold text-white">
                {formatMoney(portfolio.cash.availableBalance, portfolio.currency)}
              </p>
              <p className="tabular-nums mt-1 text-[11px] text-amber-300">
                Locked in Open Orders: {formatMoney(portfolio.cash.lockedBalance, portfolio.currency)}
              </p>
            </div>

            <div className="tf-card p-4">
              <div className="text-xs text-slate-400">Total Profit / Loss</div>
              <p
                className={`tabular-nums mt-2 text-2xl font-bold ${pnlColor(portfolio.summary.totalPnL)}`}
              >
                {formatMoney(portfolio.summary.totalPnL, portfolio.currency)}
              </p>
              <p className="tabular-nums mt-1 text-[11px] text-slate-400">
                Realized: {formatMoney(portfolio.summary.totalRealizedPnL, portfolio.currency)} · Unrealized: {formatMoney(portfolio.summary.totalUnrealizedPnL, portfolio.currency)}
              </p>
            </div>

            <div className="tf-card p-4">
              <div className="text-xs text-slate-400">Overall ROI %</div>
              <p
                className={`tabular-nums mt-2 text-2xl font-bold ${pnlColor(portfolio.summary.roiPercent)}`}
              >
                {formatPercent(portfolio.summary.roiPercent)}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                Executed Trades: {portfolio.summary.totalTrades}
              </p>
            </div>
          </div>

          {/* Holdings Table */}
          <section className="tf-card p-4">
            <h2 className="mb-3 text-sm font-semibold text-white">
              Current Holdings ({portfolio.holdings.length})
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead>
                  <tr className="border-b border-[#242629] text-[11px] uppercase text-slate-400">
                    <th className="pb-2">Asset</th>
                    <th className="pb-2 text-right">Qty</th>
                    <th className="pb-2 text-right">Avg Buy</th>
                    <th className="pb-2 text-right">Live Price</th>
                    <th className="pb-2 text-right">Current Value</th>
                    <th className="pb-2 text-right">Unrealized P&amp;L</th>
                    <th className="pb-2 text-right">Allocation</th>
                    <th className="pb-2 text-right">Quick Exit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#202226]">
                  {portfolio.holdings.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-6 text-center text-slate-400">
                        No open positions yet. Visit Terminal to place your first trade.
                      </td>
                    </tr>
                  ) : (
                    portfolio.holdings.map((h) => (
                      <tr key={h.symbol} className="hover:bg-[#181a1d]/70">
                        <td className="py-2.5">
                          <span className="font-semibold text-white">{h.symbol}</span>
                          <span className="ml-2 text-[11px] text-slate-400">{h.name}</span>
                        </td>
                        <td className="tabular-nums py-2.5 text-right text-slate-200">
                          {h.quantity}
                        </td>
                        <td className="tabular-nums py-2.5 text-right text-slate-300">
                          {formatPrice(h.avgBuyPrice)}
                        </td>
                        <td className="tabular-nums py-2.5 text-right text-white">
                          {formatPrice(h.livePrice)}
                        </td>
                        <td className="tabular-nums py-2.5 text-right font-semibold text-white">
                          {formatMoney(h.currentValue, portfolio.currency)}
                        </td>
                        <td
                          className={`tabular-nums py-2.5 text-right font-semibold ${pnlColor(h.unrealizedPnL)}`}
                        >
                          {formatMoney(h.unrealizedPnL, portfolio.currency)} ({formatPercent(h.unrealizedPnLPercent)})
                        </td>
                        <td className="tabular-nums py-2.5 text-right text-slate-300">
                          {h.allocationPercent}%
                        </td>
                        <td className="py-2.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                setPendingExit({
                                  symbol: h.symbol,
                                  quantity: h.quantity,
                                  livePrice: h.livePrice,
                                  fraction: 0.5,
                                  label: 'Trim 50%',
                                })
                              }
                              className="rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-300 hover:bg-amber-500/20"
                            >
                              50%
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setPendingExit({
                                  symbol: h.symbol,
                                  quantity: h.quantity,
                                  livePrice: h.livePrice,
                                  fraction: 1,
                                  label: 'Close 100%',
                                })
                              }
                              className="rounded border border-rose-500/40 bg-rose-500/10 px-2 py-0.5 text-[10px] font-semibold text-rose-300 hover:bg-rose-500/20"
                            >
                              Close
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Trading Activity Journal Heatmap Strip */}
          {dailyActivity.length > 0 && (
            <section className="tf-card p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-[#5ef316]" />
                  <h2 className="text-sm font-semibold text-white">
                    Recent Execution Activity
                  </h2>
                </div>
                <span className="font-mono text-[11px] text-slate-400">
                  Buy / Sell cadence (recent days)
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
                {dailyActivity.map((day) => (
                  <div
                    key={day.day}
                    className="rounded-xl border border-[#242629] bg-[#0b0c0e] p-3"
                  >
                    <div className="font-mono text-[11px] font-semibold text-white">
                      {day.day}
                    </div>
                    <div className="mt-1.5 flex items-center gap-2 text-[11px]">
                      <span className="text-[#5ef316]">{day.buys}B</span>
                      <span className="text-slate-600">/</span>
                      <span className="text-rose-400">{day.sells}S</span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#1a1c1f]">
                      <div
                        className="h-full bg-[#5ef316]"
                        style={{
                          width: `${Math.round((day.buys / day.total) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Immutable Transaction Ledger */}
          <section className="tf-card p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Transaction History ({pagination.total})
                </h2>
                <p className="text-[11px] text-slate-400">
                  Complete record of all executed buy &amp; sell orders
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  aria-label="Filter transactions by symbol"
                  value={symbolFilter}
                  onChange={(e) => {
                    setPage(1);
                    setSymbolFilter(e.target.value);
                  }}
                  className="rounded-xl border border-[#2a2c30] bg-[#181a1d] px-2.5 py-1.5 text-xs text-slate-200 outline-none focus:border-emerald-500"
                >
                  {SYMBOLS.map((s) => (
                    <option key={s || 'all'} value={s}>
                      {s || 'All Symbols'}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter transactions by order side"
                  value={sideFilter}
                  onChange={(e) => {
                    setPage(1);
                    setSideFilter(e.target.value);
                  }}
                  className="rounded-xl border border-[#2a2c30] bg-[#181a1d] px-2.5 py-1.5 text-xs text-slate-200 outline-none focus:border-emerald-500"
                >
                  <option value="">All Sides</option>
                  <option value="BUY">BUY</option>
                  <option value="SELL">SELL</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead>
                  <tr className="border-b border-[#242629] text-[11px] uppercase text-slate-400">
                    <th className="pb-2">Timestamp</th>
                    <th className="pb-2">Symbol</th>
                    <th className="pb-2">Side</th>
                    <th className="pb-2 text-right">Price</th>
                    <th className="pb-2 text-right">Qty</th>
                    <th className="pb-2 text-right">Total Amount</th>
                    <th className="pb-2 text-right">Reference ID</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#202226]">
                  {transactions.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-6 text-center text-slate-400">
                        No transactions match this filter.
                      </td>
                    </tr>
                  ) : (
                    transactions.map((tx) => (
                      <tr key={tx._id} className="hover:bg-[#181a1d]/70">
                        <td className="py-2.5 text-slate-400">
                          {formatDateTime(tx.createdAt)}
                        </td>
                        <td className="py-2.5 font-semibold text-white">{tx.symbol}</td>
                        <td className="py-2.5">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              tx.side === 'BUY'
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : 'bg-rose-500/15 text-rose-300'
                            }`}
                          >
                            {tx.side}
                          </span>
                        </td>
                        <td className="tabular-nums py-2.5 text-right text-slate-200">
                          {formatPrice(tx.price)}
                        </td>
                        <td className="tabular-nums py-2.5 text-right text-slate-200">
                          {tx.quantity}
                        </td>
                        <td className="tabular-nums py-2.5 text-right font-semibold text-white">
                          {formatPrice(tx.totalAmount)}
                        </td>
                        <td className="py-2.5 text-right font-mono text-[10px] text-slate-400">
                          {tx.idempotencyKey}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {pagination.totalPages > 1 && (
              <div className="mt-3 flex items-center justify-end gap-2 text-xs">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded border border-[#2a2c30] px-2.5 py-1 text-slate-300 disabled:opacity-40"
                >
                  Prev
                </button>
                <span className="text-slate-400">
                  Page {pagination.page} / {pagination.totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded border border-[#2a2c30] px-2.5 py-1 text-slate-300 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}
          </section>
        </>
      ) : null}

      {/* Top Traders Leaderboard */}
      <section className="tf-card p-4">
        <div className="mb-3 flex items-center gap-2">
          <Award className="h-4 w-4 text-amber-400" />
          <h2 className="text-sm font-semibold text-white">Top Traders Leaderboard</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#242629] text-[11px] uppercase text-slate-400">
                <th className="pb-2">Rank</th>
                <th className="pb-2">Trader</th>
                <th className="pb-2 text-right">Net Worth</th>
                <th className="pb-2 text-right">ROI %</th>
                <th className="pb-2 text-right">Trades</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#202226]">
              {leaderboard.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-5 text-center text-slate-400">
                    No traders ranked yet.
                  </td>
                </tr>
              ) : (
                leaderboard.map((row) => (
                  <tr key={row.userId} className="hover:bg-[#181a1d]/70">
                    <td className="py-2.5 font-bold text-amber-300">#{row.rank}</td>
                    <td className="py-2.5 font-medium text-white">{row.name}</td>
                    <td className="tabular-nums py-2.5 text-right text-slate-200">
                      {formatMoney(row.totalNetWorth, 'INR')}
                    </td>
                    <td className={`tabular-nums py-2.5 text-right font-semibold ${pnlColor(row.roiPercent)}`}>
                      {formatPercent(row.roiPercent)}
                    </td>
                    <td className="tabular-nums py-2.5 text-right text-slate-400">
                      {row.totalTrades}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmModal
        open={Boolean(pendingExit)}
        title={pendingExit ? `${pendingExit.label} ${pendingExit.symbol}?` : ''}
        description={
          pendingExit
            ? `Sell ${Math.round(pendingExit.fraction * 100)}% of your ${pendingExit.quantity} ${pendingExit.symbol} holding at current market spot (~${formatPrice(pendingExit.livePrice)})?`
            : ''
        }
        confirmLabel={pendingExit?.label || 'Confirm Exit'}
        variant="danger"
        busy={exiting}
        onCancel={() => setPendingExit(null)}
        onConfirm={handleConfirmQuickExit}
      />
    </div>
  );
}
