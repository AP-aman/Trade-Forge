'use client';

import { useCallback, useEffect, useState } from 'react';
import { Bell, Clock, History, RefreshCw, XCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { usePriceStream } from '@/hooks/usePriceStream';
import { marketApi, portfolioApi, tradeApi } from '@/lib/api';
import { formatDateTime, formatPercent, formatPrice, isPositive } from '@/lib/format';
import MarketWatchlist from '@/components/MarketWatchlist';
import TradingChart from '@/components/TradingChart';
import OrderTicket from '@/components/OrderTicket';

const INTERVALS = ['1m', '5m', '15m', '1h', '1d'];

export default function TerminalPage() {
  const { isAuthenticated, updateWallet, refreshProfile } = useAuth();
  const { pricesBySymbol, priceList, status: wsStatus } = usePriceStream();

  const [selectedSymbol, setSelectedSymbol] = useState('BTCUSDT');
  const [interval, setInterval] = useState('1d');
  const [candles, setCandles] = useState([]);
  const [chartMeta, setChartMeta] = useState(null);
  const [chartLoading, setChartLoading] = useState(false);

  const [activeTab, setActiveTab] = useState('open');
  const [orders, setOrders] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [holdingsMap, setHoldingsMap] = useState({});
  const [cancellingId, setCancellingId] = useState(null);

  const loadCandles = useCallback(async (sym, tf) => {
    setChartLoading(true);
    try {
      const data = await marketApi.getCandles(sym, tf, 100);
      setCandles(data.candles || []);
      setChartMeta({ source: data.source, isSimulated: data.isSimulated });
    } catch {
      setCandles([]);
    } finally {
      setChartLoading(false);
    }
  }, []);

  const loadAccountActivity = useCallback(async () => {
    if (!isAuthenticated) {
      setOrders([]);
      setNotifications([]);
      setHoldingsMap({});
      return;
    }

    try {
      const [ordData, notifData, portData] = await Promise.all([
        tradeApi.getOrders({ limit: 40 }),
        portfolioApi.getNotifications(),
        portfolioApi.getSummary(),
      ]);

      setOrders(ordData.orders || []);
      setNotifications(notifData.notifications || []);

      const nextHoldings = {};
      for (const h of portData.holdings || []) {
        nextHoldings[h.symbol] = h.quantity;
      }
      setHoldingsMap(nextHoldings);
    } catch {
      // Transient fetch errors are tolerated on background refreshes
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadCandles(selectedSymbol, interval);
  }, [selectedSymbol, interval, loadCandles]);

  useEffect(() => {
    loadAccountActivity();
  }, [loadAccountActivity]);

  // Periodically refresh OPEN orders & wallet so automated Phase 6/8 fills appear cleanly
  useEffect(() => {
    if (!isAuthenticated) return undefined;
    const timer = window.setInterval(() => {
      loadAccountActivity();
      refreshProfile();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [isAuthenticated, loadAccountActivity, refreshProfile]);

  const handleCancelOrder = async (orderId) => {
    setCancellingId(orderId);
    try {
      const data = await tradeApi.cancelOrder(orderId);
      if (data?.wallet) updateWallet(data.wallet);
      await loadAccountActivity();
    } finally {
      setCancellingId(null);
    }
  };

  const liveTick = pricesBySymbol[selectedSymbol] || null;
  const openOrders = orders.filter((o) => o.status === 'OPEN');

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Watchlist */}
        <div className="lg:col-span-3">
          <MarketWatchlist
            prices={priceList}
            selectedSymbol={selectedSymbol}
            onSelectSymbol={setSelectedSymbol}
            wsStatus={wsStatus}
          />
        </div>

        {/* Center Candlestick Chart */}
        <div className="flex flex-col rounded-xl border border-[#1f293d] bg-[#111622] p-4 lg:col-span-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-white">{selectedSymbol}</h1>
                <span
                  className={`rounded px-2 py-0.5 text-[10px] font-semibold uppercase ${
                    liveTick?.isSimulated ?? chartMeta?.isSimulated
                      ? 'bg-slate-700/60 text-slate-300'
                      : 'bg-emerald-500/15 text-emerald-300'
                  }`}
                >
                  {liveTick?.source || chartMeta?.source || 'feed'}
                </span>
              </div>
              <div className="mt-0.5 flex items-baseline gap-2.5">
                <span className="tabular-nums text-xl font-bold text-white">
                  {liveTick ? formatPrice(liveTick.price) : '—'}
                </span>
                {liveTick && (
                  <span
                    className={`tabular-nums text-xs font-semibold ${
                      isPositive(liveTick.changePercent24h)
                        ? 'text-emerald-400'
                        : 'text-rose-400'
                    }`}
                  >
                    {formatPercent(liveTick.changePercent24h)} (24h)
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-[#0b0e14] p-1">
              {INTERVALS.map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => setInterval(tf)}
                  className={`rounded px-2.5 py-1 text-xs font-semibold transition ${
                    interval === tf
                      ? 'bg-[#1f293d] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tf}
                </button>
              ))}
              <button
                type="button"
                onClick={() => loadCandles(selectedSymbol, interval)}
                title="Refresh Candles"
                className="ml-1 rounded p-1 text-slate-400 hover:text-white"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${chartLoading ? 'animate-spin' : ''}`}
                />
              </button>
            </div>
          </div>

          <TradingChart candles={candles} livePrice={liveTick?.price || null} />
        </div>

        {/* Order Ticket */}
        <div className="lg:col-span-3">
          <OrderTicket
            symbol={selectedSymbol}
            liveTick={liveTick}
            heldQuantity={holdingsMap[selectedSymbol] || '0'}
            onTradeSuccess={() => loadAccountActivity()}
          />
        </div>
      </div>

      {/* Bottom Orders & Notifications Dock */}
      <section className="rounded-xl border border-[#1f293d] bg-[#111622]">
        <div className="flex items-center justify-between border-b border-[#1f293d] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('open')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'open'
                  ? 'bg-[#1a2234] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              Open Orders ({openOrders.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'history'
                  ? 'bg-[#1a2234] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <History className="h-3.5 w-3.5" />
              Order History ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('alerts')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'alerts'
                  ? 'bg-[#1a2234] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Bell className="h-3.5 w-3.5" />
              Trade Alerts ({notifications.length})
            </button>
          </div>
        </div>

        <div className="overflow-x-auto p-4">
          {!isAuthenticated ? (
            <p className="py-4 text-center text-xs text-slate-400">
              Sign in to view your live open orders, order history, and post-trade alerts.
            </p>
          ) : activeTab === 'alerts' ? (
            notifications.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-400">
                No BullMQ execution alerts yet. Place a trade to see real-time post-trade notifications.
              </p>
            ) : (
              <div className="space-y-2">
                {notifications.map((n, i) => (
                  <div
                    key={`${n.orderId}-${i}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#1f293d] bg-[#0d121c] px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-emerald-300">
                      {n.message}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {formatDateTime(n.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )
          ) : (
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#1f293d] text-[11px] uppercase text-slate-400">
                  <th className="pb-2 font-medium">Time</th>
                  <th className="pb-2 font-medium">Symbol</th>
                  <th className="pb-2 font-medium">Side</th>
                  <th className="pb-2 font-medium">Type</th>
                  <th className="pb-2 font-medium text-right">Qty</th>
                  <th className="pb-2 font-medium text-right">Target / Filled</th>
                  <th className="pb-2 font-medium text-right">Status</th>
                  {activeTab === 'open' && (
                    <th className="pb-2 font-medium text-right">Action</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1a2234]">
                {(activeTab === 'open' ? openOrders : orders).length === 0 ? (
                  <tr>
                    <td
                      colSpan={activeTab === 'open' ? 8 : 7}
                      className="py-6 text-center text-slate-400"
                    >
                      No orders found.
                    </td>
                  </tr>
                ) : (
                  (activeTab === 'open' ? openOrders : orders).map((order) => (
                    <tr key={order._id} className="hover:bg-[#151b28]/60">
                      <td className="py-2.5 text-slate-400">
                        {formatDateTime(order.createdAt)}
                      </td>
                      <td className="py-2.5 font-semibold text-white">
                        {order.symbol}
                      </td>
                      <td className="py-2.5">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            order.side === 'BUY'
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-rose-500/15 text-rose-300'
                          }`}
                        >
                          {order.side}
                        </span>
                      </td>
                      <td className="py-2.5 text-slate-300">{order.orderType}</td>
                      <td className="tabular-nums py-2.5 text-right text-white">
                        {order.quantity}
                      </td>
                      <td className="tabular-nums py-2.5 text-right text-slate-200">
                        {order.filledPrice
                          ? formatPrice(order.filledPrice)
                          : formatPrice(order.targetPrice)}
                      </td>
                      <td className="py-2.5 text-right">
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                            order.status === 'FILLED'
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : order.status === 'OPEN'
                                ? 'bg-amber-500/15 text-amber-300'
                                : 'bg-slate-700/60 text-slate-300'
                          }`}
                        >
                          {order.status}
                        </span>
                      </td>
                      {activeTab === 'open' && (
                        <td className="py-2.5 text-right">
                          <button
                            type="button"
                            disabled={cancellingId === order._id}
                            onClick={() => handleCancelOrder(order._id)}
                            className="inline-flex items-center gap-1 rounded border border-rose-500/40 bg-rose-500/10 px-2 py-1 text-[11px] font-medium text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                          >
                            <XCircle className="h-3 w-3" />
                            Cancel
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
