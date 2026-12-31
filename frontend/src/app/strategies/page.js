'use client';

import { useCallback, useEffect, useId, useState } from 'react';
import { useRouter } from 'next/navigation';
import Decimal from 'decimal.js';
import { Play, Power, Trash2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { strategyApi } from '@/lib/api';
import { formatDateTime, formatMoney, formatPercent, isPositive } from '@/lib/format';
import EquityCurveChart from '@/components/EquityCurveChart';
import { AnimatedBotsIcon } from '@/components/AnimatedIcons';
import ConfirmModal from '@/components/ConfirmModal';
import PageSkeleton from '@/components/PageSkeleton';

const SYMBOLS = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'RELIANCE', 'TCS', 'INFY'];
const INDICATORS = ['SMA', 'EMA', 'RSI', 'BOLLINGER'];
const INTERVALS = ['1m', '5m', '15m', '1h', '1d'];

const STRATEGY_PRESETS = [
  {
    label: 'BTC Golden Cross',
    name: 'BTC Golden Cross',
    symbol: 'BTCUSDT',
    indicatorType: 'SMA',
    interval: '1d',
    orderQuantity: '0.05',
    shortWindow: 5,
    longWindow: 20,
  },
  {
    label: 'RSI Dip Buyer',
    name: 'ETH RSI Rebound',
    symbol: 'ETHUSDT',
    indicatorType: 'RSI',
    interval: '1h',
    orderQuantity: '0.5',
    rsiPeriod: 14,
    oversold: 30,
    overbought: 70,
  },
  {
    label: 'NSE Bollinger',
    name: 'RELIANCE Mean Rev',
    symbol: 'RELIANCE',
    indicatorType: 'BOLLINGER',
    interval: '15m',
    orderQuantity: '5',
    bbPeriod: 20,
    stdDev: 2,
  },
];

export default function StrategiesPage() {
  const router = useRouter();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [strategies, setStrategies] = useState([]);
  const [loadingStrategies, setLoadingStrategies] = useState(true);
  const [selectedReport, setSelectedReport] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const formId = useId();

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

  const applyPreset = (preset) => {
    setName(preset.name);
    setSymbol(preset.symbol);
    setIndicatorType(preset.indicatorType);
    setInterval(preset.interval);
    setOrderQuantity(preset.orderQuantity);
    if (preset.shortWindow) setShortWindow(preset.shortWindow);
    if (preset.longWindow) setLongWindow(preset.longWindow);
    if (preset.rsiPeriod) setRsiPeriod(preset.rsiPeriod);
    if (preset.oversold) setOversold(preset.oversold);
    if (preset.overbought) setOverbought(preset.overbought);
    if (preset.bbPeriod) setBbPeriod(preset.bbPeriod);
    if (preset.stdDev) setStdDev(preset.stdDev);
    setFeedback(null);
  };

  const rulePreview =
    indicatorType === 'SMA' || indicatorType === 'EMA'
      ? `BUY ${orderQuantity || '0'} ${symbol} when ${indicatorType}(${shortWindow}) crosses above ${indicatorType}(${longWindow}) on ${interval} candles; SELL on cross below.`
      : indicatorType === 'RSI'
        ? `BUY ${orderQuantity || '0'} ${symbol} when RSI(${rsiPeriod}) drops below ${oversold} on ${interval} candles; SELL when RSI rises above ${overbought}.`
        : `BUY ${orderQuantity || '0'} ${symbol} near lower Bollinger(${bbPeriod}, ${stdDev}σ) band on ${interval} candles; SELL near upper band.`;

  const loadStrategies = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoadingStrategies(true);
    try {
      const data = await strategyApi.list();
      setStrategies(data.strategies || []);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Unable to load saved strategies.',
      });
    } finally {
      setLoadingStrategies(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace('/login');
      return;
    }
    if (!authLoading && isAuthenticated) {
      loadStrategies();
    }
  }, [authLoading, isAuthenticated, loadStrategies, router]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setFeedback(null);

    try {
      const parsedQty = new Decimal(orderQuantity.trim());
      if (!parsedQty.isFinite() || parsedQty.lte(0)) {
        setFeedback({ type: 'error', message: 'Bot Order Qty must be greater than 0.' });
        return;
      }
    } catch {
      setFeedback({ type: 'error', message: 'Please enter a valid numeric Bot Order Qty.' });
      return;
    }

    setCreating(true);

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
      setSelectedReport({ strategyId: strategy._id, strategyName: strategy.name, ...report });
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

  const handleDelete = async () => {
    if (!pendingDelete) return;
    const strategyId = pendingDelete._id;
    setBusyId(strategyId);
    setFeedback(null);
    try {
      await strategyApi.remove(strategyId);
      setStrategies((prev) => prev.filter((s) => s._id !== strategyId));
      setSelectedReport((prev) =>
        prev?.strategyId === strategyId ? null : prev
      );
      setFeedback({
        type: 'success',
        message: `Deleted strategy "${pendingDelete.name}".`,
      });
      setPendingDelete(null);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Failed to delete strategy.',
      });
    } finally {
      setBusyId(null);
    }
  };

  if (authLoading) {
    return <PageSkeleton variant="strategies" />;
  }

  if (!isAuthenticated) {
    return null;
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
          role="status"
          aria-live="polite"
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
          className="tf-card space-y-3 p-4 lg:col-span-4"
        >
          <div className="flex items-center gap-2 border-b border-[#242629] pb-2">
            <AnimatedBotsIcon className="h-4 w-5 text-[#5ef316]" />
            <h2 className="text-sm font-semibold text-white">Create Algo Strategy</h2>
          </div>

          <div>
            <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-slate-400">
              1-Click Presets
            </span>
            <div className="flex flex-wrap gap-1.5">
              {STRATEGY_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="rounded-lg border border-[#2a2c30] bg-[#0b0c0e] px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:border-[#5ef316]/50 hover:text-[#5ef316]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor={`${formId}-name`} className="mb-1 block text-[11px] text-slate-400">Strategy Name</label>
            <input
              id={`${formId}-name`}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full rounded-xl border border-[#2a2c30] bg-[#181a1d] px-3 py-2 text-xs text-white outline-none transition focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor={`${formId}-symbol`} className="mb-1 block text-[11px] text-slate-400">Symbol</label>
              <select
                id={`${formId}-symbol`}
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
                className="w-full rounded-xl border border-[#2a2c30] bg-[#181a1d] px-2.5 py-2 text-xs text-white outline-none focus:border-emerald-500"
              >
                {SYMBOLS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={`${formId}-indicator`} className="mb-1 block text-[11px] text-slate-400">Indicator</label>
              <select
                id={`${formId}-indicator`}
                value={indicatorType}
                onChange={(e) => setIndicatorType(e.target.value)}
                className="w-full rounded-xl border border-[#2a2c30] bg-[#181a1d] px-2.5 py-2 text-xs text-white outline-none focus:border-emerald-500"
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
                  className="w-full rounded-xl border border-[#2a2c30] bg-[#181a1d] px-3 py-2 text-xs text-white outline-none focus:border-emerald-500"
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
                  className="w-full rounded-xl border border-[#2a2c30] bg-[#181a1d] px-3 py-2 text-xs text-white outline-none focus:border-emerald-500"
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
                  className="w-full rounded-xl border border-[#2a2c30] bg-[#181a1d] px-2.5 py-2 text-xs text-white outline-none focus:border-emerald-500"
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
                  className="w-full rounded-xl border border-[#2a2c30] bg-[#181a1d] px-2.5 py-2 text-xs text-white outline-none focus:border-emerald-500"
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
                  className="w-full rounded-xl border border-[#2a2c30] bg-[#181a1d] px-2.5 py-2 text-xs text-white outline-none focus:border-emerald-500"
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
                  className="w-full rounded-xl border border-[#2a2c30] bg-[#181a1d] px-3 py-2 text-xs text-white outline-none focus:border-emerald-500"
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
                  className="w-full rounded-xl border border-[#2a2c30] bg-[#181a1d] px-3 py-2 text-xs text-white outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor={`${formId}-interval`} className="mb-1 block text-[11px] text-slate-400">Timeframe</label>
              <select
                id={`${formId}-interval`}
                value={interval}
                onChange={(e) => setInterval(e.target.value)}
                className="w-full rounded-xl border border-[#2a2c30] bg-[#181a1d] px-2.5 py-2 text-xs text-white outline-none focus:border-emerald-500"
              >
                {INTERVALS.map((tf) => (
                  <option key={tf} value={tf}>
                    {tf}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={`${formId}-qty`} className="mb-1 block text-[11px] text-slate-400">Bot Order Qty</label>
              <input
                id={`${formId}-qty`}
                type="text"
                inputMode="decimal"
                value={orderQuantity}
                onChange={(e) => setOrderQuantity(e.target.value)}
                required
                className="tabular-nums w-full rounded-xl border border-[#2a2c30] bg-[#181a1d] px-3 py-2 text-xs text-white outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Natural-Language Rule Preview */}
          <div className="rounded-xl border border-[#242629] bg-[#0b0c0e] p-3 text-[11px] leading-relaxed text-slate-300">
            <span className="mr-1.5 font-mono text-[10px] font-bold uppercase text-[#5ef316]">
              Rule:
            </span>
            {rulePreview}
          </div>

          <button
            type="submit"
            disabled={creating}
            className="tf-btn-emerald w-full py-2.5 text-xs"
          >
            {creating ? 'Saving Strategy...' : 'Save Trading Strategy'}
          </button>
        </form>

        {/* Saved Strategies + Backtest Viewer */}
        <div className="space-y-6 lg:col-span-8">
          <div className="tf-card p-4">
            <h2 className="mb-3 text-sm font-semibold text-white">
              My Strategies ({strategies.length})
            </h2>
            {loadingStrategies && strategies.length === 0 ? (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="h-28 animate-pulse rounded-xl bg-[#181a1d]" />
                <div className="h-28 animate-pulse rounded-xl bg-[#181a1d]" />
              </div>
            ) : strategies.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                No strategies saved yet. Create one on the left to start backtesting.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {strategies.map((s) => (
                  <div
                    key={s._id}
                    className="flex flex-col justify-between rounded-xl border border-[#26282b] bg-[#0b0c0e] p-3.5"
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
                        onClick={() => setPendingDelete(s)}
                        aria-label={`Delete strategy ${s.name}`}
                        title="Delete Strategy"
                        className="ml-auto rounded-md border border-[#2a2c30] p-1.5 text-slate-400 hover:border-rose-500/40 hover:text-rose-300"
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
            <div className="tf-card space-y-4 p-4">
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
                <div className="rounded-xl border border-[#26282b] bg-[#0b0c0e] p-3">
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
                <div className="rounded-xl border border-[#26282b] bg-[#0b0c0e] p-3">
                  <div className="text-[10px] uppercase text-slate-400">Win Rate</div>
                  <div className="tabular-nums mt-1 text-lg font-bold text-white">
                    {selectedReport.backtest.winRate}%
                  </div>
                </div>
                <div className="rounded-xl border border-[#26282b] bg-[#0b0c0e] p-3">
                  <div className="text-[10px] uppercase text-slate-400">Max Drawdown</div>
                  <div className="tabular-nums mt-1 text-lg font-bold text-rose-400">
                    -{selectedReport.backtest.maxDrawdown}%
                  </div>
                </div>
                <div className="rounded-xl border border-[#26282b] bg-[#0b0c0e] p-3">
                  <div className="text-[10px] uppercase text-slate-400">Sharpe Ratio</div>
                  <div className="tabular-nums mt-1 text-lg font-bold text-sky-400">
                    {selectedReport.backtest.sharpeRatio}
                  </div>
                </div>
                <div className="rounded-xl border border-[#26282b] bg-[#0b0c0e] p-3">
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
                      <tr className="border-b border-[#242629] text-[10px] uppercase text-slate-400">
                        <th className="pb-1.5">Time</th>
                        <th className="pb-1.5">Signal</th>
                        <th className="pb-1.5 text-right">Price</th>
                        <th className="pb-1.5 text-right">Qty</th>
                        <th className="pb-1.5 text-right">P&amp;L</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#202226]">
                      {selectedReport.summary.trades.slice(-10).map((t, i) => (
                        <tr key={`${t.timestamp}-${i}`} className="hover:bg-[#181a1d]/70">
                          <td className="py-1.5 text-slate-400">{formatDateTime(t.timestamp)}</td>
                          <td className="py-1.5">
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                t.side === 'BUY'
                                  ? 'bg-emerald-500/15 text-emerald-300'
                                  : 'bg-rose-500/15 text-rose-300'
                              }`}
                            >
                              {t.side}
                            </span>
                          </td>
                          <td className="tabular-nums py-1.5 text-right text-slate-200">{t.price}</td>
                          <td className="tabular-nums py-1.5 text-right text-slate-300">{t.quantity}</td>
                          <td
                            className={`tabular-nums py-1.5 text-right font-semibold ${
                              t.pnl && Number(t.pnl) < 0
                                ? 'text-rose-400'
                                : 'text-emerald-300'
                            }`}
                          >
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

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title="Delete Trading Strategy?"
        description={
          pendingDelete
            ? `Are you sure you want to permanently remove "${pendingDelete.name}" (${pendingDelete.symbol} · ${pendingDelete.indicatorType})? Automated bot triggers for this rule will stop immediately.`
            : ''
        }
        confirmLabel="Delete Strategy"
        variant="danger"
        busy={Boolean(pendingDelete && busyId === pendingDelete._id)}
        onCancel={() => setPendingDelete(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
