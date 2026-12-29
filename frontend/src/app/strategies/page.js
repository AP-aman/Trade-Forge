'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Bot, Lock, Play, Power, Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { strategyApi } from '@/lib/api';
import { formatDateTime, formatMoney, formatPercent, isPositive } from '@/lib/format';
import EquityCurveChart from '@/components/EquityCurveChart';

const SYMBOLS = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'RELIANCE', 'TCS', 'INFY'];
const INDICATORS = ['SMA', 'EMA', 'RSI', 'BOLLINGER'];
const INTERVALS = ['1m', '5m', '15m', '1h', '1d'];

export default function StrategiesPage() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [strategies, setStrategies] = useState([]);
  const [selectedReport, setSelectedReport] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  // Builder Form State
  const [name, setName] = useState('BTC Golden Cross');
  const [symbol, setSymbol] = useState('BTCUSDT');
  const [indicatorType, setIndicatorType] = useState('SMA');
  const [interval, setInterval] = useState('1d');
  const [orderQuantity, setOrderQuantity] = useState('0.05');
  const [shortWindow, setShortWindow] = useState(5);
  const [longWindow, setLongWindow] = useState(20);
  const [rsiPeriod, setRsiPeriod] = useState(14);
  const [oversold, setOversold] = useState(30);
  const [overbought, setOverbought] = useState(70);
  const [bbPeriod, setBbPeriod] = useState(20);
  const [stdDev, setStdDev] = useState(2);
  const [creating, setCreating] = useState(false);

  const loadStrategies = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const data = await strategyApi.list();
      setStrategies(data.strategies || []);
    } catch {
      // Handled silently on empty state
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      loadStrategies();
    }
  }, [authLoading, isAuthenticated, loadStrategies]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    setFeedback(null);

    let indicatorParams = {};
    if (indicatorType === 'SMA' || indicatorType === 'EMA') {
      indicatorParams = {
        shortWindow: Number(shortWindow),
        longWindow: Number(longWindow),
      };
    } else if (indicatorType === 'RSI') {
      indicatorParams = {
        period: Number(rsiPeriod),
        oversold: Number(oversold),
        overbought: Number(overbought),
      };
    } else {
      indicatorParams = {
        period: Number(bbPeriod),
        stdDev: Number(stdDev),
      };
    }

    try {
      await strategyApi.create({
        name: name.trim(),
        symbol,
        indicatorType,
        params: {
          ...indicatorParams,
          interval,
          orderQuantity: orderQuantity.trim(),
          cooldownSeconds: 60,
        },
      });
      setFeedback({ type: 'success', message: 'Strategy saved! Run a Backtest before turning Bot ON.' });
      await loadStrategies();
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setCreating(false);
    }
  };

  const handleBacktest = async (strategy) => {
    setBusyId(strategy._id);
    setFeedback(null);
    try {
      const report = await strategyApi.runBacktest(strategy._id, {
        interval: strategy.params?.interval || '1d',
        limit: 100,
        initialCapital: '100000.00',
      });
      setSelectedReport({ strategyName: strategy.name, ...report });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggle = async (strategy) => {
    setBusyId(strategy._id);
    setFeedback(null);
    try {
      const data = await strategyApi.toggle(strategy._id, !strategy.isActive);
      setStrategies((prev) =>
        prev.map((s) => (s._id === strategy._id ? data.strategy : s))
      );
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (strategyId) => {
    setBusyId(strategyId);
    try {
      await strategyApi.remove(strategyId);
      setStrategies((prev) => prev.filter((s) => s._id !== strategyId));
    } finally {
      setBusyId(null);
    }
  };

  if (!authLoading && !isAuthenticated) {
    return (
      <div className="mx-auto my-10 max-w-lg rounded-xl border border-[#1f293d] bg-[#111622] p-8 text-center">
        <Lock className="mx-auto mb-2 h-6 w-6 text-slate-400" />
        <h1 className="text-base font-semibold text-white">Algo Studio & Backtest Lab</h1>
        <p className="mt-1 text-xs text-slate-400">
          Sign in to build SMA/EMA/RSI/Bollinger strategies, run Decimal.js backtests, and toggle live paper bots.
        </p>
        <Link
          href="/login"
          className="mt-4 inline-block rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
        >
          Login to Continue
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white">Algo Studio & Backtest Lab</h1>
        <p className="text-xs text-slate-400">
          Backtest strategy rules against historical candles, inspect ROI & Max Drawdown, then toggle live automated execution
        </p>
      </div>

      {feedback && (
        <div
          className={`rounded-lg border px-4 py-2.5 text-xs ${
            feedback.type === 'success'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
          }`}
        >
          {feedback.message}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Strategy Builder Form */}
        <form
          onSubmit={handleCreate}
          className="space-y-3 rounded-xl border border-[#1f293d] bg-[#111622] p-4 lg:col-span-4"
        >
          <div className="flex items-center gap-2 border-b border-[#1f293d] pb-2">
            <Bot className="h-4 w-4 text-emerald-400" />
            <h2 className="text-sm font-semibold text-white">Create Algo Strategy</h2>
          </div>

          <div>
            <label className="mb-1 block text-[11px] text-slate-400">Strategy Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full rounded-lg border border-[#253047] bg-[#0b0e14] px-3 py-2 text-xs text-white outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Symbol</label>
              <select
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
                className="w-full rounded-lg border border-[#253047] bg-[#0b0e14] px-2.5 py-2 text-xs text-white"
              >
                {SYMBOLS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Indicator</label>
              <select
                value={indicatorType}
                onChange={(e) => setIndicatorType(e.target.value)}
                className="w-full rounded-lg border border-[#253047] bg-[#0b0e14] px-2.5 py-2 text-xs text-white"
              >
                {INDICATORS.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {(indicatorType === 'SMA' || indicatorType === 'EMA') && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">Fast Window</label>
                <input
                  type="number"
                  min={2}
                  max={100}
                  value={shortWindow}
                  onChange={(e) => setShortWindow(e.target.value)}
                  className="w-full rounded-lg border border-[#253047] bg-[#0b0e14] px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">Slow Window</label>
                <input
                  type="number"
                  min={3}
                  max={200}
                  value={longWindow}
                  onChange={(e) => setLongWindow(e.target.value)}
                  className="w-full rounded-lg border border-[#253047] bg-[#0b0e14] px-3 py-2 text-xs text-white"
                />
              </div>
            </div>
          )}

          {indicatorType === 'RSI' && (
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">Period</label>
                <input
                  type="number"
                  min={2}
                  max={50}
                  value={rsiPeriod}
                  onChange={(e) => setRsiPeriod(e.target.value)}
                  className="w-full rounded-lg border border-[#253047] bg-[#0b0e14] px-2.5 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">Buy &lt;</label>
                <input
                  type="number"
                  min={5}
                  max={49}
                  value={oversold}
                  onChange={(e) => setOversold(e.target.value)}
                  className="w-full rounded-lg border border-[#253047] bg-[#0b0e14] px-2.5 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">Sell &gt;</label>
                <input
                  type="number"
                  min={51}
                  max={95}
                  value={overbought}
                  onChange={(e) => setOverbought(e.target.value)}
                  className="w-full rounded-lg border border-[#253047] bg-[#0b0e14] px-2.5 py-2 text-xs text-white"
                />
              </div>
            </div>
          )}

          {indicatorType === 'BOLLINGER' && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">Period</label>
                <input
                  type="number"
                  min={5}
                  max={100}
                  value={bbPeriod}
                  onChange={(e) => setBbPeriod(e.target.value)}
                  className="w-full rounded-lg border border-[#253047] bg-[#0b0e14] px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-slate-400">StdDev (k)</label>
                <input
                  type="number"
                  step="0.5"
                  min={0.5}
                  max={5}
                  value={stdDev}
                  onChange={(e) => setStdDev(e.target.value)}
                  className="w-full rounded-lg border border-[#253047] bg-[#0b0e14] px-3 py-2 text-xs text-white"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Timeframe</label>
              <select
                value={interval}
                onChange={(e) => setInterval(e.target.value)}
                className="w-full rounded-lg border border-[#253047] bg-[#0b0e14] px-2.5 py-2 text-xs text-white"
              >
                {INTERVALS.map((tf) => (
                  <option key={tf} value={tf}>
                    {tf}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-400">Bot Order Qty</label>
              <input
                type="text"
                value={orderQuantity}
                onChange={(e) => setOrderQuantity(e.target.value)}
                required
                className="tabular-nums w-full rounded-lg border border-[#253047] bg-[#0b0e14] px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="w-full rounded-lg bg-emerald-500 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
          >
            {creating ? 'Saving Strategy...' : 'Save Trading Strategy'}
          </button>
        </form>

        {/* Saved Strategies + Backtest Viewer */}
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-xl border border-[#1f293d] bg-[#111622] p-4">
            <h2 className="mb-3 text-sm font-semibold text-white">
              My Strategies ({strategies.length})
            </h2>
            {strategies.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                No strategies saved yet. Create one on the left to start backtesting.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {strategies.map((s) => (
                  <div
                    key={s._id}
                    className="flex flex-col justify-between rounded-lg border border-[#1f293d] bg-[#0d121c] p-3.5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-semibold text-white">{s.name}</h3>
                          <p className="text-[11px] text-slate-400">
                            {s.symbol} · {s.indicatorType} ({s.params?.interval || '1d'}) · Qty{' '}
                            {s.params?.orderQuantity || '0.1'}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            s.isActive
                              ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30'
                              : 'bg-slate-700/60 text-slate-300'
                          }`}
                        >
                          {s.isActive ? 'Bot ON' : 'Paused'}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={busyId === s._id}
                        onClick={() => handleBacktest(s)}
                        className="inline-flex items-center gap-1 rounded-md border border-sky-500/40 bg-sky-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-sky-300 hover:bg-sky-500/20 disabled:opacity-50"
                      >
                        <Play className="h-3 w-3" />
                        Run Backtest
                      </button>

                      <button
                        type="button"
                        disabled={busyId === s._id}
                        onClick={() => handleToggle(s)}
                        className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-[11px] font-semibold disabled:opacity-50 ${
                          s.isActive
                            ? 'border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
                            : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                        }`}
                      >
                        <Power className="h-3 w-3" />
                        {s.isActive ? 'Turn OFF' : 'Turn ON Bot'}
                      </button>

                      <button
                        type="button"
                        disabled={busyId === s._id}
                        onClick={() => handleDelete(s._id)}
                        title="Delete Strategy"
                        className="ml-auto rounded-md border border-[#253047] p-1.5 text-slate-400 hover:border-rose-500/40 hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Backtest Results & Equity Curve */}
          {selectedReport && (
            <div className="space-y-4 rounded-xl border border-[#1f293d] bg-[#111622] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-white">
                    Backtest Report: {selectedReport.strategyName}
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    {selectedReport.summary.symbol} ({selectedReport.summary.interval}) ·{' '}
                    {selectedReport.summary.candlesAnalyzed} candles ({selectedReport.summary.candleSource})
                  </p>
                </div>
                <span className="tabular-nums text-xs font-semibold text-slate-300">
                  Final Equity: {formatMoney(selectedReport.summary.finalEquity, 'INR')}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                <div className="rounded-lg border border-[#1f293d] bg-[#0d121c] p-3">
                  <div className="text-[10px] uppercase text-slate-400">ROI</div>
                  <div
                    className={`tabular-nums mt-1 text-lg font-bold ${
                      isPositive(selectedReport.backtest.roi)
                        ? 'text-emerald-400'
                        : 'text-rose-400'
                    }`}
                  >
                    {formatPercent(selectedReport.backtest.roi)}
                  </div>
                </div>
                <div className="rounded-lg border border-[#1f293d] bg-[#0d121c] p-3">
                  <div className="text-[10px] uppercase text-slate-400">Win Rate</div>
                  <div className="tabular-nums mt-1 text-lg font-bold text-white">
                    {selectedReport.backtest.winRate}%
                  </div>
                </div>
                <div className="rounded-lg border border-[#1f293d] bg-[#0d121c] p-3">
                  <div className="text-[10px] uppercase text-slate-400">Max Drawdown</div>
                  <div className="tabular-nums mt-1 text-lg font-bold text-rose-400">
                    -{selectedReport.backtest.maxDrawdown}%
                  </div>
                </div>
                <div className="rounded-lg border border-[#1f293d] bg-[#0d121c] p-3">
                  <div className="text-[10px] uppercase text-slate-400">Sharpe Ratio</div>
                  <div className="tabular-nums mt-1 text-lg font-bold text-sky-400">
                    {selectedReport.backtest.sharpeRatio}
                  </div>
                </div>
                <div className="rounded-lg border border-[#1f293d] bg-[#0d121c] p-3">
                  <div className="text-[10px] uppercase text-slate-400">Profit Factor</div>
                  <div className="tabular-nums mt-1 text-lg font-bold text-emerald-300">
                    {selectedReport.backtest.profitFactor}
                  </div>
                </div>
              </div>

              <EquityCurveChart equityCurve={selectedReport.backtest.equityCurve} />

              {selectedReport.summary.trades?.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#1f293d] text-[10px] uppercase text-slate-400">
                        <th className="pb-1.5">Time</th>
                        <th className="pb-1.5">Signal</th>
                        <th className="pb-1.5 text-right">Price</th>
                        <th className="pb-1.5 text-right">Qty</th>
                        <th className="pb-1.5 text-right">P&amp;L</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1a2234]">
                      {selectedReport.summary.trades.slice(-10).map((t, i) => (
                        <tr key={`${t.timestamp}-${i}`}>
                          <td className="py-1.5 text-slate-400">{formatDateTime(t.timestamp)}</td>
                          <td className="py-1.5 font-bold text-white">{t.side}</td>
                          <td className="tabular-nums py-1.5 text-right text-slate-200">{t.price}</td>
                          <td className="tabular-nums py-1.5 text-right text-slate-300">{t.quantity}</td>
                          <td className="tabular-nums py-1.5 text-right text-emerald-300">
                            {t.pnl ?? '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
