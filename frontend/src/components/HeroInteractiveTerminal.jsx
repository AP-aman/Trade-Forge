'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import Decimal from 'decimal.js';
import {
  ArrowRight,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import { usePriceStream } from '@/hooks/usePriceStream';
import { formatMoney, formatPrice } from '@/lib/format';
import { MagneticAction, SpotlightCard } from '@/components/SpotlightCard';
import {
  AnimatedBotsIcon,
  AnimatedChartIcon,
  AnimatedWalletIcon,
} from '@/components/AnimatedIcons';

const SIM_ASSETS = [
  { symbol: 'BTCUSDT', label: 'BTC', quoteCurrency: 'USDT', fallback: '49642.50', qtyScale: 4 },
  { symbol: 'ETHUSDT', label: 'ETH', quoteCurrency: 'USDT', fallback: '2840.20', qtyScale: 3 },
  { symbol: 'RELIANCE', label: 'REL', quoteCurrency: 'INR', fallback: '2984.50', qtyScale: 2 },
];

const HERO_CANDLES = [
  { x: 18, yTop: 62, yBot: 94, bull: false, o: '49,210', h: '49,380', l: '48,920', c: '49,040' },
  { x: 38, yTop: 70, yBot: 108, bull: false, o: '49,040', h: '49,120', l: '48,680', c: '48,790' },
  { x: 58, yTop: 76, yBot: 102, bull: true, o: '48,790', h: '49,050', l: '48,710', c: '48,980' },
  { x: 78, yTop: 58, yBot: 86, bull: true, o: '48,980', h: '49,320', l: '48,940', c: '49,240' },
  { x: 98, yTop: 46, yBot: 74, bull: true, o: '49,240', h: '49,510', l: '49,180', c: '49,420' },
  { x: 118, yTop: 52, yBot: 72, bull: false, o: '49,420', h: '49,490', l: '49,220', c: '49,280' },
  { x: 138, yTop: 34, yBot: 64, bull: true, o: '49,280', h: '49,610', l: '49,240', c: '49,540' },
  { x: 158, yTop: 24, yBot: 48, bull: true, o: '49,540', h: '49,780', l: '49,480', c: '49,710' },
  { x: 178, yTop: 18, yBot: 42, bull: true, o: '49,710', h: '49,920', l: '49,660', c: '49,850' },
  { x: 198, yTop: 28, yBot: 50, bull: false, o: '49,850', h: '49,890', l: '49,540', c: '49,600' },
  { x: 218, yTop: 14, yBot: 36, bull: true, o: '49,600', h: '49,980', l: '49,580', c: '49,910' },
];

const HERO_STRATEGIES = [
  { id: 'SMA', name: 'BTC Golden Cross', roi: '+18.4%', sharpe: '1.94', win: '68.0%', dd: '-4.1%' },
  { id: 'RSI', name: 'RSI Dip Buyer', roi: '+24.2%', sharpe: '2.18', win: '72.5%', dd: '-3.4%' },
  { id: 'BB', name: 'Bollinger Mean Rev', roi: '+15.9%', sharpe: '1.68', win: '64.0%', dd: '-4.8%' },
];

const INITIAL_CASH = '100000.00';
const INITIAL_HOLDINGS = {
  BTCUSDT: '0.1500',
  ETHUSDT: '2.000',
  RELIANCE: '4.00',
};
const ALLOCATION_PRESETS = [10000, 25000, 50000];

export default function HeroInteractiveTerminal() {
  const { pricesBySymbol } = usePriceStream();
  const [symbol, setSymbol] = useState('BTCUSDT');
  const [orderType, setOrderType] = useState('MARKET');
  const [limitTarget, setLimitTarget] = useState('');
  const [amount, setAmount] = useState(25000);
  const [cash, setCash] = useState(INITIAL_CASH);
  const [holdings, setHoldings] = useState(INITIAL_HOLDINGS);
  const [feedback, setFeedback] = useState(null);
  const [hoverCandleIdx, setHoverCandleIdx] = useState(null);
  const [selectedStrat, setSelectedStrat] = useState('SMA');

  const activeAsset = SIM_ASSETS.find((a) => a.symbol === symbol) || SIM_ASSETS[0];
  const currentPrice = pricesBySymbol?.[symbol]?.price || activeAsset.fallback;
  const activeQuoteCurrency =
    pricesBySymbol?.[symbol]?.quoteCurrency || activeAsset.quoteCurrency;

  const portfolioStats = useMemo(() => {
    let holdingsVal = new Decimal(0);
    for (const item of SIM_ASSETS) {
      const qty = new Decimal(holdings[item.symbol] || '0');
      const px = new Decimal(pricesBySymbol?.[item.symbol]?.price || item.fallback);
      holdingsVal = holdingsVal.plus(qty.mul(px));
    }
    const netWorth = new Decimal(cash).plus(holdingsVal);
    const roiPct = netWorth.minus(INITIAL_CASH).div(INITIAL_CASH).mul(100);
    return {
      cashFormatted: formatMoney(cash),
      netWorthFormatted: formatMoney(netWorth.toFixed(2)),
      roiFormatted: `${roiPct.gte(0) ? '+' : ''}${roiPct.toFixed(2)}%`,
      roiPositive: roiPct.gte(0),
    };
  }, [cash, holdings, pricesBySymbol]);

  const executeSimulatedOrder = (side) => {
    const execPriceStr =
      orderType === 'LIMIT' && limitTarget.trim()
        ? limitTarget.trim()
        : currentPrice;
    let px;
    try {
      px = new Decimal(execPriceStr);
      if (!px.isFinite() || px.lte(0)) {
        setFeedback({ ok: false, msg: 'Enter a valid Limit Target price > 0.' });
        return;
      }
    } catch {
      setFeedback({ ok: false, msg: 'Invalid numeric Limit price.' });
      return;
    }
    const orderBudget = new Decimal(amount);
    if (px.lte(0)) return;

    const orderQty = orderBudget.div(px);

    if (side === 'BUY') {
      const cashDec = new Decimal(cash);
      if (cashDec.lt(orderBudget)) {
        setFeedback({
          ok: false,
          msg: 'Not enough demo cash — try a smaller amount or Reset.',
        });
        return;
      }
      const nextCash = cashDec.minus(orderBudget).toFixed(2);
      const nextQty = new Decimal(holdings[symbol] || '0')
        .plus(orderQty)
        .toFixed(activeAsset.qtyScale);
      setCash(nextCash);
      setHoldings((prev) => ({ ...prev, [symbol]: nextQty }));
      setFeedback({
        ok: true,
        msg: `${orderType} BUY simulated: +${orderQty.toFixed(activeAsset.qtyScale)} ${symbol} @ ${formatPrice(px.toFixed(2))} ${activeQuoteCurrency}`,
      });
      return;
    }

    const currentQty = new Decimal(holdings[symbol] || '0');
    if (currentQty.lte(0)) {
      setFeedback({
        ok: false,
        msg: `No ${symbol} left to sell — simulate a BUY first.`,
      });
      return;
    }

    const sellQty = Decimal.min(currentQty, orderQty);
    const proceeds = sellQty.mul(px);
    const nextCash = new Decimal(cash).plus(proceeds).toFixed(2);
    const nextQty = currentQty.minus(sellQty).toFixed(activeAsset.qtyScale);

    setCash(nextCash);
    setHoldings((prev) => ({ ...prev, [symbol]: nextQty }));
    setFeedback({
      ok: true,
      msg: `${orderType} SELL simulated: -${sellQty.toFixed(activeAsset.qtyScale)} ${symbol} (+${formatMoney(proceeds.toFixed(2))})`,
    });
  };

  const resetSandbox = () => {
    setCash(INITIAL_CASH);
    setHoldings(INITIAL_HOLDINGS);
    setFeedback({ ok: true, msg: 'Sandbox reset to ₹1,00,000.00 paper cash.' });
  };

  const hoveredCandle =
    hoverCandleIdx !== null ? HERO_CANDLES[hoverCandleIdx] : null;
  const activeStrat =
    HERO_STRATEGIES.find((s) => s.id === selectedStrat) || HERO_STRATEGIES[0];

  return (
    <section className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl border border-[#26282b] bg-[#121315]/95 px-6 pb-12 pt-12 text-center shadow-2xl">
      <div
        aria-hidden="true"
        className="aurora-rays pointer-events-none absolute inset-x-0 top-0 h-56"
      />

      <div className="relative">
        <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
          Forge your market edge.
        </h1>

        <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
          Trade crypto &amp; equities in real time, test strategies on historical
          charts, and automate your trades — starting with{' '}
          <span className="font-semibold text-white">₹1,00,000</span> virtual
          capital.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <MagneticAction>
            <Link
              href="/register"
              className="tf-btn-emerald inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm"
            >
              Get started
              <ArrowRight className="h-4 w-4" />
            </Link>
          </MagneticAction>

          <MagneticAction strength={4}>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-full border border-[#2a2c30] bg-[#181a1d] px-7 py-3 text-sm font-semibold text-slate-200 transition hover:border-emerald-500/40 hover:text-white"
            >
              Login to Terminal
            </Link>
          </MagneticAction>
        </div>

        {/* Staggered Interactive Multi-Panel Hero Sandbox */}
        <div className="relative mx-auto mt-12 grid max-w-4xl grid-cols-1 items-center gap-4 md:grid-cols-12">
          {/* Left Panel: Live Interactive Paper Portfolio */}
          <SpotlightCard className="tf-card-inner p-4 text-left shadow-xl md:col-span-3 md:translate-y-4">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Paper Portfolio</span>
              <AnimatedWalletIcon className="h-3.5 w-3.5 text-[#5ef316]" />
            </div>
            <div className="tabular-nums mt-2 text-lg font-bold text-white">
              {portfolioStats.cashFormatted}
            </div>
            <div className="mt-0.5 flex items-center justify-between text-[10px]">
              <span className="text-slate-400">Cash Available</span>
              <span
                className={`tabular-nums font-semibold ${
                  portfolioStats.roiPositive ? 'text-[#5ef316]' : 'text-rose-400'
                }`}
              >
                {portfolioStats.roiFormatted} Net
              </span>
            </div>
            <div className="mt-3.5 space-y-2 border-t border-[#26282b] pt-3 text-[11px]">
              {SIM_ASSETS.map((a) => (
                <div key={a.symbol} className="flex justify-between">
                  <span className="text-slate-300">{a.symbol}</span>
                  <span className="tabular-nums font-mono text-emerald-400">
                    {holdings[a.symbol]} {a.label}
                  </span>
                </div>
              ))}
            </div>
          </SpotlightCard>

          {/* Center Panel: Try-Before-You-Sign-Up Interactive Mini Terminal */}
          <div className="rounded-2xl border border-emerald-500/35 bg-[#0b0c0d] p-4 sm:p-5 text-left shadow-2xl shadow-emerald-950/30 md:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#232528] pb-3">
              <div className="flex items-center gap-2">
                <AnimatedChartIcon className="h-4 w-4 text-[#5ef316]" />
                <div className="flex items-center gap-1 rounded-lg bg-[#141618] p-0.5">
                  {SIM_ASSETS.map((a) => (
                    <button
                      key={a.symbol}
                      type="button"
                      onClick={() => {
                        setSymbol(a.symbol);
                        setLimitTarget('');
                      }}
                      className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold transition ${
                        symbol === a.symbol
                          ? 'bg-[#5ef316] text-[#08090a]'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
                <span className="tabular-nums font-mono text-[11px] font-semibold text-white">
                  {formatPrice(currentPrice)}{' '}
                  <span className="text-[9px] text-slate-400">{activeQuoteCurrency}</span>
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setOrderType((t) => {
                      const next = t === 'MARKET' ? 'LIMIT' : 'MARKET';
                      if (next === 'LIMIT' && !limitTarget) {
                        setLimitTarget(String(currentPrice));
                      }
                      return next;
                    })
                  }
                  className="rounded-md border border-[#2a2c30] bg-[#141618] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#5ef316] transition hover:border-[#5ef316]/60"
                >
                  {orderType}
                </button>
                {orderType === 'LIMIT' && (
                  <input
                    type="text"
                    inputMode="decimal"
                    value={limitTarget}
                    onChange={(e) => setLimitTarget(e.target.value)}
                    aria-label="Simulated Limit Price"
                    placeholder={String(currentPrice)}
                    className="tabular-nums w-20 rounded-md border border-[#5ef316]/45 bg-[#141618] px-1.5 py-0.5 font-mono text-[10px] text-white outline-none focus:border-[#5ef316]"
                  />
                )}
                <button
                  type="button"
                  onClick={resetSandbox}
                  title="Reset demo cash to ₹1,00,000"
                  aria-label="Reset hero paper sandbox"
                  className="rounded-md border border-[#2a2c30] bg-[#141618] p-1 text-slate-400 transition hover:text-[#5ef316]"
                >
                  <RotateCcw className="h-3 w-3" />
                </button>
              </div>
            </div>

            {/* Interactive Hoverable Candlestick Preview */}
            <div className="relative mt-3 rounded-xl border border-[#222427] bg-[#08090a] p-2.5">
              {hoveredCandle && (
                <div className="mb-1 flex items-center justify-between font-mono text-[9px] text-slate-300">
                  <span>O:{hoveredCandle.o}</span>
                  <span className="text-[#5ef316]">H:{hoveredCandle.h}</span>
                  <span className="text-rose-400">L:{hoveredCandle.l}</span>
                  <span className="font-bold text-white">C:{hoveredCandle.c}</span>
                </div>
              )}
              <svg
                viewBox="0 0 240 120"
                className="h-28 w-full"
                aria-label="Interactive trading candlestick preview"
                onMouseLeave={() => setHoverCandleIdx(null)}
              >
                <line x1="0" y1="30" x2="240" y2="30" stroke="#1b1d20" strokeDasharray="3 3" />
                <line x1="0" y1="65" x2="240" y2="65" stroke="#1b1d20" strokeDasharray="3 3" />
                <line x1="0" y1="100" x2="240" y2="100" stroke="#1b1d20" strokeDasharray="3 3" />
                {HERO_CANDLES.map((c, idx) => {
                  const color = c.bull ? '#5ef316' : '#f43f5e';
                  const active = hoverCandleIdx === idx;
                  return (
                    <g
                      key={c.x}
                      tabIndex={0}
                      role="button"
                      aria-label={`Candle ${idx + 1}: Open ${c.o}, Close ${c.c}`}
                      className="cursor-crosshair outline-none"
                      onMouseEnter={() => setHoverCandleIdx(idx)}
                      onFocus={() => setHoverCandleIdx(idx)}
                      onClick={() => setHoverCandleIdx(idx)}
                    >
                      {active && (
                        <line
                          x1={c.x}
                          y1="0"
                          x2={c.x}
                          y2="120"
                          stroke="#5ef316"
                          strokeOpacity="0.35"
                          strokeDasharray="2 2"
                        />
                      )}
                      <rect x={c.x - 8} y="0" width="16" height="120" fill="transparent" />
                      <line
                        x1={c.x}
                        y1={Math.max(4, c.yTop - 8)}
                        x2={c.x}
                        y2={Math.min(116, c.yBot + 8)}
                        stroke={color}
                        strokeWidth={active ? '2.2' : '1.5'}
                      />
                      <rect
                        x={c.x - 4}
                        y={c.yTop}
                        width="8"
                        height={c.yBot - c.yTop}
                        rx="1.5"
                        fill={color}
                        opacity={active ? 1 : 0.9}
                      />
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Interactive Try-It Order Controls */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                {ALLOCATION_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmount(preset)}
                    className={`rounded-lg border px-2 py-1 font-mono text-[10px] font-semibold transition ${
                      amount === preset
                        ? 'border-[#5ef316]/70 bg-[#1a2216] text-[#5ef316]'
                        : 'border-[#25282c] bg-[#141618] text-slate-400 hover:text-white'
                    }`}
                  >
                    ₹{preset / 1000}k
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => executeSimulatedOrder('BUY')}
                  className="rounded-lg bg-gradient-to-r from-[#52e30e] to-[#74ff33] px-3 py-1.5 text-[11px] font-extrabold text-[#08090a] shadow-md shadow-[#5ef316]/20 transition hover:brightness-110 active:scale-95"
                >
                  Simulate BUY
                </button>
                <button
                  type="button"
                  onClick={() => executeSimulatedOrder('SELL')}
                  className="rounded-lg border border-rose-500/40 bg-rose-500/20 px-3 py-1.5 text-[11px] font-extrabold text-rose-300 transition hover:bg-rose-500 hover:text-white active:scale-95"
                >
                  Simulate SELL
                </button>
              </div>
            </div>

            {feedback ? (
              <div
                role="status"
                aria-live="polite"
                className={`mt-2.5 flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[10px] ${
                  feedback.ok
                    ? 'border-[#5ef316]/35 bg-[#5ef316]/10 text-[#8bff4d]'
                    : 'border-rose-500/35 bg-rose-500/10 text-rose-300'
                }`}
              >
                <CheckCircle2 className="h-3 w-3 shrink-0" />
                <span className="truncate">{feedback.msg}</span>
              </div>
            ) : (
              <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
                <span>Click Simulate BUY/SELL to test instant fills</span>
                <span className="text-emerald-400">Zero Login Needed</span>
              </div>
            )}
          </div>

          {/* Right Panel: Interactive Algo Studio Strategy Preview */}
          <SpotlightCard className="tf-card-inner p-4 text-left shadow-xl md:col-span-3 md:translate-y-4">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Algo Studio</span>
              <AnimatedBotsIcon className="h-4 w-5 text-[#5ef316]" />
            </div>
            <div className="mt-1.5 flex items-center gap-1">
              {HERO_STRATEGIES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedStrat(s.id)}
                  className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold transition ${
                    selectedStrat === s.id
                      ? 'bg-[#5ef316] text-[#08090a]'
                      : 'bg-[#0e1012] text-slate-400 hover:text-white'
                  }`}
                >
                  {s.id}
                </button>
              ))}
            </div>
            <div className="mt-2 truncate text-xs font-bold text-white">
              {activeStrat.name}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
              <div className="rounded-lg bg-[#0c0d0e] p-2">
                <div className="text-slate-400">ROI</div>
                <div className="tabular-nums font-bold text-emerald-400">
                  {activeStrat.roi}
                </div>
              </div>
              <div className="rounded-lg bg-[#0c0d0e] p-2">
                <div className="text-slate-400">Sharpe</div>
                <div className="tabular-nums font-bold text-sky-400">
                  {activeStrat.sharpe}
                </div>
              </div>
              <div className="rounded-lg bg-[#0c0d0e] p-2">
                <div className="text-slate-400">Win Rate</div>
                <div className="tabular-nums font-bold text-white">
                  {activeStrat.win}
                </div>
              </div>
              <div className="rounded-lg bg-[#0c0d0e] p-2">
                <div className="text-slate-400">Drawdown</div>
                <div className="tabular-nums font-bold text-rose-400">
                  {activeStrat.dd}
                </div>
              </div>
            </div>
          </SpotlightCard>
        </div>
      </div>
    </section>
  );
}
