'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  Bot,
  CandlestickChart,
  ChevronRight,
  Laptop,
  Layers,
  LineChart,
  Monitor,
  Smartphone,
  Sparkles,
  Tablet,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { usePriceStream } from '@/hooks/usePriceStream';
import { formatPercent, formatPrice, isNegative, isPositive } from '@/lib/format';
import FaqAccordion from '@/components/FaqAccordion';

const PREVIEW_CANDLES = [
  { x: 18, yTop: 62, yBot: 94, bull: false },
  { x: 38, yTop: 70, yBot: 108, bull: false },
  { x: 58, yTop: 76, yBot: 102, bull: true },
  { x: 78, yTop: 58, yBot: 86, bull: true },
  { x: 98, yTop: 46, yBot: 74, bull: true },
  { x: 118, yTop: 52, yBot: 72, bull: false },
  { x: 138, yTop: 34, yBot: 64, bull: true },
  { x: 158, yTop: 24, yBot: 48, bull: true },
  { x: 178, yTop: 18, yBot: 42, bull: true },
  { x: 198, yTop: 28, yBot: 50, bull: false },
  { x: 218, yTop: 14, yBot: 36, bull: true },
];

const BENTO_CANDLES = [
  { x: 24, yTop: 54, yBot: 92, wickTop: 38, wickBot: 110, bull: true },
  { x: 64, yTop: 46, yBot: 82, wickTop: 30, wickBot: 96, bull: true },
  { x: 104, yTop: 52, yBot: 88, wickTop: 40, wickBot: 104, bull: false },
  { x: 144, yTop: 60, yBot: 126, wickTop: 48, wickBot: 138, bull: false },
  { x: 184, yTop: 84, yBot: 126, wickTop: 66, wickBot: 138, bull: true },
  { x: 224, yTop: 94, yBot: 116, wickTop: 82, wickBot: 134, bull: false },
  { x: 264, yTop: 92, yBot: 112, wickTop: 84, wickBot: 122, bull: true },
];

const ASSET_TILES = [
  { label: 'BTC', accent: 'bg-amber-500/20 text-amber-300 border-amber-500/35' },
  { label: 'ETH', accent: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/35' },
  { label: 'SOL', accent: 'bg-[#5ef316]/20 text-[#5ef316] border-[#5ef316]/40' },
  { label: 'REL', accent: 'bg-sky-500/20 text-sky-300 border-sky-500/35' },
  { label: 'TCS', accent: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/35' },
  { label: 'INFY', accent: 'bg-blue-500/20 text-blue-300 border-blue-500/35' },
  { label: 'SMA', accent: 'bg-[#5ef316]/15 text-[#8bff4d] border-[#5ef316]/35' },
  { label: 'EMA', accent: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/35' },
  { label: 'RSI', accent: 'bg-purple-500/20 text-purple-300 border-purple-500/35' },
  { label: 'BB', accent: 'bg-rose-500/20 text-rose-300 border-rose-500/35' },
  { label: 'LMT', accent: 'bg-amber-500/15 text-amber-200 border-amber-500/30' },
  { label: 'SL/TP', accent: 'bg-[#5ef316]/15 text-[#5ef316] border-[#5ef316]/35' },
];

const PLATFORMS = [
  { id: 'Web App', icon: Laptop, badge: 'Instant Browser Terminal' },
  { id: 'Desktop', icon: Monitor, badge: 'Full Widescreen Workspace' },
  { id: 'Mobile', icon: Smartphone, badge: 'Trade Anywhere on Phone' },
  { id: 'Tablet', icon: Tablet, badge: 'Touch-Ready Charts' },
];

export default function LandingShowcase() {
  const { priceList, pricesBySymbol } = usePriceStream();
  const [selectedDevice, setSelectedDevice] = useState('Web App');
  const [activeStep, setActiveStep] = useState(0);
  const [hoveredStep, setHoveredStep] = useState(null);

  useEffect(() => {
    if (hoveredStep !== null) return undefined;
    const timer = window.setInterval(() => {
      setActiveStep((prev) => (prev + 1) % 3);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [hoveredStep]);

  const highlightedStep = hoveredStep !== null ? hoveredStep : activeStep;

  const btcTick = pricesBySymbol?.BTCUSDT;
  const liveTagPrice = btcTick ? formatPrice(btcTick.price) : '49,642.50';
  const activePlatform =
    PLATFORMS.find((p) => p.id === selectedDevice) || PLATFORMS[0];

  return (
    <div className="space-y-20 pb-4">
      {/* Live Market Ticker Strip — Seamless Infinite Marquee */}
      <section
        id="markets"
        className="tf-marquee-wrap relative overflow-hidden rounded-xl border border-[#232528] bg-[#0c0d0e]/95 py-2.5"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-[#0c0d0e] to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-[#0c0d0e] to-transparent"
        />

        {priceList.length === 0 ? (
          <div className="tf-marquee-track text-xs text-slate-400">
            {[0, 1].map((dup) => (
              <div
                key={`connecting-${dup}`}
                aria-hidden={dup === 1}
                className="flex shrink-0 items-center gap-8 pr-8"
              >
                {[
                  'BTCUSDT · Live Crypto',
                  'ETHUSDT · Live Crypto',
                  'SOLUSDT · Live Crypto',
                  'RELIANCE · Indian Equity',
                  'TCS · Indian Equity',
                  'INFY · Indian Equity',
                  'SMA / EMA / RSI / Bollinger',
                ].map((label, i) => (
                  <span key={`${dup}-${i}`} className="inline-flex items-center gap-2 whitespace-nowrap">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#5ef316]" />
                    <span>{label}</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        ) : (
          <div className="tf-marquee-track text-xs">
            {[0, 1].map((half) => (
              <div
                key={`half-${half}`}
                aria-hidden={half === 1}
                className="flex shrink-0 items-center gap-8 pr-8"
              >
                {[...priceList, ...priceList].map((tick, idx) => {
                  const pos = isPositive(tick.changePercent24h);
                  const neg = isNegative(tick.changePercent24h);
                  return (
                    <div
                      key={`${half}-${idx}-${tick.symbol}`}
                      className="flex items-center gap-2 whitespace-nowrap"
                    >
                      <span className="font-semibold text-slate-200">
                        {tick.symbol}
                      </span>
                      <span className="tabular-nums text-slate-300">
                        {formatPrice(tick.price)}
                      </span>
                      <span
                        className={`tabular-nums font-semibold ${
                          pos
                            ? 'text-emerald-400'
                            : neg
                              ? 'text-rose-400'
                              : 'text-slate-400'
                        }`}
                      >
                        {formatPercent(tick.changePercent24h)}
                      </span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Editorial Hero with Parrot Green Aurora Rays */}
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
            Trade crypto &amp; equities in real time, test strategies on
            historical charts, and automate your trades — starting with{' '}
            <span className="font-semibold text-white">₹1,00,000</span> virtual
            capital.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/register"
              className="tf-btn-emerald inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm"
            >
              Get started
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-full border border-[#2a2c30] bg-[#181a1d] px-7 py-3 text-sm font-semibold text-slate-200 transition hover:border-emerald-500/40 hover:text-white"
            >
              Login to Terminal
            </Link>
          </div>

          {/* Staggered Multi-Panel Product Showcase */}
          <div className="relative mx-auto mt-12 grid max-w-4xl grid-cols-1 items-center gap-4 md:grid-cols-12">
            {/* Left Panel: Portfolio Preview */}
            <div className="tf-card-inner p-4 text-left shadow-xl md:col-span-3 md:translate-y-4">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Paper Portfolio</span>
                <Wallet className="h-3.5 w-3.5 text-emerald-400" />
              </div>
              <div className="tabular-nums mt-2 text-xl font-bold text-white">
                ₹1,14,280.50
              </div>
              <div className="mt-0.5 text-[11px] font-semibold text-emerald-400">
                +14.28% Overall ROI
              </div>
              <div className="mt-4 space-y-2 border-t border-[#26282b] pt-3 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-300">BTCUSDT</span>
                  <span className="tabular-nums text-emerald-400">+₹8,420</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">RELIANCE</span>
                  <span className="tabular-nums text-emerald-400">+₹3,910</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">ETHUSDT</span>
                  <span className="tabular-nums text-emerald-400">+₹1,950</span>
                </div>
              </div>
            </div>

            {/* Center Panel: Terminal & Candlestick Preview */}
            <div className="rounded-2xl border border-emerald-500/35 bg-[#0b0c0d] p-5 text-left shadow-2xl shadow-emerald-950/30 md:col-span-6">
              <div className="flex items-center justify-between border-b border-[#232528] pb-3">
                <div className="flex items-center gap-2">
                  <CandlestickChart className="h-4 w-4 text-emerald-400" />
                  <span className="text-xs font-bold text-white">
                    BTCUSDT · Live Terminal
                  </span>
                  <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                    LIVE
                  </span>
                </div>
                <div className="flex gap-1.5">
                  <span className="rounded bg-gradient-to-r from-[#52e30e] to-[#74ff33] px-2 py-0.5 text-[10px] font-bold text-[#08090a]">
                    BUY
                  </span>
                  <span className="rounded bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300">
                    SELL
                  </span>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-[#222427] bg-[#08090a] p-3">
                <svg
                  viewBox="0 0 240 120"
                  className="h-32 w-full"
                  aria-label="Trading candlestick preview"
                >
                  <line
                    x1="0"
                    y1="30"
                    x2="240"
                    y2="30"
                    stroke="#1b1d20"
                    strokeDasharray="3 3"
                  />
                  <line
                    x1="0"
                    y1="65"
                    x2="240"
                    y2="65"
                    stroke="#1b1d20"
                    strokeDasharray="3 3"
                  />
                  <line
                    x1="0"
                    y1="100"
                    x2="240"
                    y2="100"
                    stroke="#1b1d20"
                    strokeDasharray="3 3"
                  />
                  {PREVIEW_CANDLES.map((c) => {
                    const color = c.bull ? '#5ef316' : '#f43f5e';
                    return (
                      <g key={c.x}>
                        <line
                          x1={c.x}
                          y1={Math.max(4, c.yTop - 8)}
                          x2={c.x}
                          y2={Math.min(116, c.yBot + 8)}
                          stroke={color}
                          strokeWidth="1.5"
                        />
                        <rect
                          x={c.x - 4}
                          y={c.yTop}
                          width="8"
                          height={c.yBot - c.yTop}
                          rx="1.5"
                          fill={color}
                        />
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
                <span>Order Types: Market · Limit · Stop-Loss · Take-Profit</span>
                <span className="text-emerald-400">Instant Execution</span>
              </div>
            </div>

            {/* Right Panel: Quant Backtest Preview */}
            <div className="tf-card-inner p-4 text-left shadow-xl md:col-span-3 md:translate-y-4">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Algo Studio</span>
                <Bot className="h-3.5 w-3.5 text-emerald-400" />
              </div>
              <div className="mt-1.5 text-xs font-bold text-white">
                BTC Golden Cross
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-lg bg-[#0c0d0e] p-2">
                  <div className="text-slate-400">ROI</div>
                  <div className="tabular-nums font-bold text-emerald-400">
                    +18.4%
                  </div>
                </div>
                <div className="rounded-lg bg-[#0c0d0e] p-2">
                  <div className="text-slate-400">Sharpe</div>
                  <div className="tabular-nums font-bold text-sky-400">1.94</div>
                </div>
                <div className="rounded-lg bg-[#0c0d0e] p-2">
                  <div className="text-slate-400">Win Rate</div>
                  <div className="tabular-nums font-bold text-white">68.0%</div>
                </div>
                <div className="rounded-lg bg-[#0c0d0e] p-2">
                  <div className="text-slate-400">Drawdown</div>
                  <div className="tabular-nums font-bold text-rose-400">
                    -4.1%
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Key Capability Pillars */}
      <section id="features" className="mx-auto max-w-5xl">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="tf-card p-5 transition hover:border-emerald-500/35">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
              <TrendingUp className="h-4 w-4" />
            </div>
            <h2 className="mt-3.5 text-sm font-bold text-white">
              Live Market Prices
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Stream real-time crypto &amp; equity price ticks and interactive
              candlestick charts without delays.
            </p>
          </div>

          <div className="tf-card p-5 transition hover:border-emerald-500/35">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
              <Layers className="h-4 w-4" />
            </div>
            <h2 className="mt-3.5 text-sm font-bold text-white">
              Protected Virtual Wallet
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Exact balance tracking, live P&amp;L analytics, and a complete
              trade history passbook.
            </p>
          </div>

          <div
            id="algo-quant"
            className="tf-card p-5 transition hover:border-emerald-500/35"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
              <LineChart className="h-4 w-4" />
            </div>
            <h2 className="mt-3.5 text-sm font-bold text-white">
              Strategy Backtesting
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Test SMA, EMA, RSI &amp; Bollinger rules on past market data with
              ROI, win rate, and risk reports.
            </p>
          </div>

          <div className="tf-card p-5 transition hover:border-emerald-500/35">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
              <Bot className="h-4 w-4" />
            </div>
            <h2 className="mt-3.5 text-sm font-bold text-white">
              1-Click Auto Trading
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Activate verified strategies to automate buy &amp; sell orders
              with instant execution alerts.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 1 & 2 (Images 1 & 2): Bento Grid — "Why choose a TradeForge demo account?" */}
      <section className="mx-auto max-w-5xl space-y-10 pt-2">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            <span className="text-[#5ef316]">Why choose</span> a TradeForge
            <br className="hidden sm:inline" /> demo account?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-slate-400">
            Paper trading lets you make mistakes that cost nothing and learn
            from them long before risking real capital.
          </p>
        </div>

        {/* Staggered 2-Column Bento Layout */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Left Column Stack */}
          <div className="flex flex-col gap-5">
            {/* Bento 1: ₹1,00,000 Virtual Funds */}
            <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-[#26282b] bg-[#141517] px-6 pt-7 text-center shadow-xl">
              <div>
                <h3 className="text-xl font-bold text-white">
                  ₹1,00,000 in virtual funds
                </h3>
                <p className="mt-1.5 text-xs text-slate-400">
                  Practice 24/7 with no deposit or payment details
                </p>
              </div>

              {/* Stylized Gold + Parrot Glow Coins Stack */}
              <div className="relative mt-6 flex h-44 items-end justify-center overflow-hidden">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0 h-32 w-64 rounded-full bg-amber-500/20 blur-2xl"
                />
                <svg
                  viewBox="0 0 320 155"
                  className="h-40 w-full max-w-[300px]"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="coinGold" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#fde047" />
                      <stop offset="55%" stopColor="#f59e0b" />
                      <stop offset="100%" stopColor="#b45309" />
                    </linearGradient>
                    <linearGradient id="coinEdge" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#fbbf24" />
                      <stop offset="100%" stopColor="#92400e" />
                    </linearGradient>
                  </defs>

                  {/* Left Coin Stack */}
                  <rect x="26" y="102" width="76" height="54" rx="12" fill="url(#coinEdge)" />
                  <ellipse cx="64" cy="102" rx="38" ry="11" fill="url(#coinGold)" />
                  <ellipse cx="64" cy="120" rx="38" ry="9" fill="none" stroke="#92400e" strokeWidth="1.5" />
                  <ellipse cx="64" cy="136" rx="38" ry="9" fill="none" stroke="#92400e" strokeWidth="1.5" />

                  {/* Right Coin Stack */}
                  <rect x="218" y="96" width="76" height="60" rx="12" fill="url(#coinEdge)" />
                  <ellipse cx="256" cy="96" rx="38" ry="11" fill="url(#coinGold)" />
                  <ellipse cx="256" cy="115" rx="38" ry="9" fill="none" stroke="#92400e" strokeWidth="1.5" />
                  <ellipse cx="256" cy="133" rx="38" ry="9" fill="none" stroke="#92400e" strokeWidth="1.5" />

                  {/* Hero Center Tilted Coin */}
                  <g transform="translate(160, 96) rotate(-18)">
                    <circle cx="4" cy="4" r="54" fill="#92400e" />
                    <circle cx="0" cy="0" r="54" fill="url(#coinGold)" stroke="#fef08a" strokeWidth="2.5" />
                    <circle cx="0" cy="0" r="42" fill="none" stroke="#d97706" strokeWidth="2" />
                    <text
                      x="0"
                      y="17"
                      textAnchor="middle"
                      fontSize="50"
                      fontWeight="800"
                      fill="#ffffff"
                      fontFamily="ui-sans-serif, system-ui, sans-serif"
                    >
                      ₹
                    </text>
                  </g>
                </svg>
              </div>
            </div>

            {/* Bento 3: Strategy Testing Card */}
            <div className="flex flex-1 flex-col justify-between rounded-3xl border border-[#26282b] bg-[#141517] p-6 text-center shadow-xl">
              <div>
                <h3 className="text-xl font-bold text-white">
                  Strategy testing
                </h3>
                <p className="mx-auto mt-1.5 max-w-xs text-xs leading-relaxed text-slate-400">
                  Experiment with trading strategies using risk tools, then
                  review your trades in analytics to see what worked
                </p>
              </div>

              <div className="mt-6 rounded-2xl border border-[#26282b] bg-[#0b0c0d] p-4 text-left">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/20 text-amber-300">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="font-semibold text-white">
                        BTC Cross · 95%
                      </div>
                      <div className="tabular-nums text-[11px] font-bold text-white">
                        ₹10,000.00{' '}
                        <span className="text-[#5ef316]">↑</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-slate-400">1d backtest</div>
                    <div className="tabular-nums text-xs font-bold text-[#5ef316]">
                      +₹1,840.00
                    </div>
                  </div>
                </div>

                {/* Mini Equity Curve Line */}
                <div className="relative my-3 rounded-xl border border-[#1d1f23] bg-[#08090a] p-2">
                  <svg viewBox="0 0 260 68" className="h-16 w-full" aria-hidden="true">
                    <line
                      x1="12"
                      y1="44"
                      x2="250"
                      y2="44"
                      stroke="#2a2c30"
                      strokeDasharray="3 3"
                    />
                    <path
                      d="M 18 44 L 45 48 L 72 32 L 96 42 L 122 24 L 154 28 L 182 36 L 210 18 L 242 12"
                      fill="none"
                      stroke="#5ef316"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle cx="18" cy="44" r="5" fill="#5ef316" />
                    <circle cx="242" cy="12" r="3.5" fill="#ffffff" />
                  </svg>
                </div>

                <div className="space-y-2">
                  <Link
                    href="/skill-hub#indicators"
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#2a2c30] bg-[#161719] py-2 text-xs font-semibold text-white transition hover:border-[#5ef316]/60 hover:text-[#5ef316]"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#5ef316]" />
                    Explore Indicators &amp; Backtest
                  </Link>
                  <Link
                    href="/order-types"
                    className="flex w-full items-center justify-between rounded-xl border border-[#26282b] bg-[#121315] px-3.5 py-2 text-xs font-medium text-slate-300 transition hover:border-[#5ef316]/50 hover:text-white"
                  >
                    <span>See Order Types on Chart</span>
                    <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column Stack */}
          <div className="flex flex-col gap-5">
            {/* Bento 2: Real Market Conditions (Candlesticks + Live White Price Pill) */}
            <div className="relative flex flex-1 flex-col justify-between overflow-hidden rounded-3xl border border-[#26282b] bg-[#141517] px-6 pt-7 text-center shadow-xl">
              <div>
                <h3 className="text-xl font-bold text-white">
                  Real market conditions
                </h3>
                <p className="mt-1.5 text-xs text-slate-400">
                  Prices that follow the market second by second
                </p>
              </div>

              <div className="relative mt-6 pb-4">
                <svg
                  viewBox="0 0 360 155"
                  className="h-48 w-full"
                  aria-label="Live candlestick ticks"
                >
                  <line x1="0" y1="35" x2="360" y2="35" stroke="#222427" />
                  <line x1="0" y1="75" x2="360" y2="75" stroke="#222427" />
                  <line x1="0" y1="115" x2="360" y2="115" stroke="#222427" />

                  {BENTO_CANDLES.map((c) => {
                    const color = c.bull ? '#5ef316' : '#f43f5e';
                    return (
                      <g key={c.x}>
                        <line
                          x1={c.x}
                          y1={c.wickTop}
                          x2={c.x}
                          y2={c.wickBot}
                          stroke={color}
                          strokeWidth="2.5"
                          strokeLinecap="round"
                        />
                        <rect
                          x={c.x - 10}
                          y={c.yTop}
                          width="20"
                          height={c.yBot - c.yTop}
                          rx="3"
                          fill={color}
                        />
                      </g>
                    );
                  })}

                  {/* Active Pulse Line + Live Dot */}
                  <line
                    x1="0"
                    y1="100"
                    x2="282"
                    y2="100"
                    stroke="#3f434a"
                    strokeDasharray="3 3"
                  />
                  <circle cx="264" cy="100" r="9" fill="rgba(94, 243, 22, 0.2)" />
                  <circle cx="264" cy="100" r="4" fill="#ffffff" />

                  {/* White Price Tag Pill */}
                  <rect
                    x="278"
                    y="85"
                    width="76"
                    height="28"
                    rx="14"
                    fill="#ffffff"
                  />
                  <text
                    x="316"
                    y="103"
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="700"
                    fill="#08090a"
                    fontFamily="ui-monospace, monospace"
                  >
                    {liveTagPrice}
                  </text>
                </svg>
              </div>
            </div>

            {/* Bento 4: Multi-Asset Markets Mosaic */}
            <div className="relative overflow-hidden rounded-3xl border border-[#26282b] bg-[#141517] px-6 pb-6 pt-7 text-center shadow-xl">
              <div>
                <h3 className="text-xl font-bold text-white">
                  Crypto &amp; Indian Equities
                </h3>
                <p className="mx-auto mt-1.5 max-w-xs text-xs leading-relaxed text-slate-400">
                  Live WebSocket crypto &amp; stock prices paired with
                  built-in algorithmic strategies in one terminal
                </p>
              </div>

              <div className="relative mt-6 grid grid-cols-4 gap-2.5 sm:grid-cols-6">
                {ASSET_TILES.map((tile) => (
                  <div
                    key={tile.label}
                    className={`flex h-11 items-center justify-center rounded-xl border font-mono text-[11px] font-bold shadow-md transition hover:scale-105 ${tile.accent}`}
                  >
                    {tile.label}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3 (Image 3): "Any device" Wide Card + Centered Open Demo Account CTA */}
      <section className="mx-auto max-w-5xl space-y-8">
        <div className="relative grid grid-cols-1 items-center gap-8 overflow-hidden rounded-3xl border border-[#26282b] bg-[#141517] lg:grid-cols-12">
          {/* Left Copy & Interactive Device Chips */}
          <div className="p-8 text-center lg:col-span-5 lg:p-10 lg:text-left">
            <h2 className="text-3xl font-extrabold tracking-tight text-white">
              Any device
            </h2>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-400 sm:text-sm">
              One trading platform for mobile, web and desktop, with your
              paper portfolio &amp; algo bots always in sync.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-2.5">
              {PLATFORMS.map((p) => {
                const Icon = p.icon;
                const active = selectedDevice === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedDevice(p.id)}
                    className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                      active
                        ? 'border-[#5ef316] bg-[#1b2217] text-[#5ef316]'
                        : 'border-[#2a2c30] bg-[#1d1f23] text-slate-200 hover:border-[#3c4047] hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{p.id}</span>
                  </button>
                );
              })}
            </div>

            <p className="mt-3 font-mono text-[11px] text-[#8bff4d]">
              {activePlatform.badge}
            </p>
          </div>

          {/* Right Layered Desktop + Mobile Preview Mockup */}
          <div className="relative px-4 pt-4 sm:px-8 lg:col-span-7 lg:pr-0 lg:pt-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-8 top-6 h-56 w-56 rounded-full bg-amber-500/20 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 right-10 h-44 w-44 rounded-full bg-[#5ef316]/15 blur-3xl"
            />

            <div className="relative">
              {/* Desktop Browser Terminal Frame */}
              <div className="rounded-t-2xl border border-b-0 border-[#2f3237] bg-[#0a0b0d] p-4 shadow-2xl">
                <div className="flex items-center justify-between border-b border-[#202226] pb-2.5 text-[10px]">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white">TradeForge</span>
                    <span className="rounded bg-[#1a1c1f] px-2 py-0.5 text-slate-300">
                      BTCUSDT
                    </span>
                    <span className="rounded bg-[#5ef316]/15 px-2 py-0.5 font-semibold text-[#5ef316]">
                      {selectedDevice}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums font-bold text-white">
                      ₹1,00,000.00
                    </span>
                    <span className="rounded bg-[#5ef316] px-2 py-0.5 font-bold text-[#08090a]">
                      Paper
                    </span>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-12 gap-3">
                  <div className="col-span-8 rounded-xl border border-[#1d1f23] bg-[#070809] p-2">
                    <svg viewBox="0 0 220 96" className="h-28 w-full" aria-hidden="true">
                      {PREVIEW_CANDLES.map((c) => {
                        const color = c.bull ? '#5ef316' : '#f43f5e';
                        return (
                          <g key={`d-${c.x}`}>
                            <line
                              x1={c.x}
                              y1={Math.max(4, c.yTop - 12)}
                              x2={c.x}
                              y2={Math.min(92, c.yBot - 6)}
                              stroke={color}
                              strokeWidth="1.4"
                            />
                            <rect
                              x={c.x - 4}
                              y={Math.max(6, c.yTop - 6)}
                              width="8"
                              height={Math.max(10, c.yBot - c.yTop)}
                              rx="1"
                              fill={color}
                            />
                          </g>
                        );
                      })}
                    </svg>
                  </div>

                  <div className="col-span-4 flex flex-col justify-between rounded-xl border border-[#1d1f23] bg-[#0b0c0e] p-2 text-[10px]">
                    <div>
                      <div className="text-slate-400">Order Qty</div>
                      <div className="mt-1 rounded border border-[#26282b] bg-[#141517] px-2 py-1 font-mono text-white">
                        0.05 BTC
                      </div>
                    </div>
                    <div className="mt-2 space-y-1.5">
                      <div className="rounded bg-[#5ef316] py-1.5 text-center font-bold text-[#08090a]">
                        BUY
                      </div>
                      <div className="rounded bg-rose-500 py-1.5 text-center font-bold text-white">
                        SELL
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Overlapping Mobile Device Frame */}
              <div className="mt-4 rounded-2xl border-2 border-[#34363b] bg-[#08090a] p-3 shadow-2xl sm:absolute sm:bottom-0 sm:left-4 sm:mt-0 sm:w-48 sm:rounded-b-none sm:border-b-0">
                <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-[#2a2c30]" />
                <div className="flex items-center justify-between text-[9px]">
                  <span className="font-mono font-bold text-white">
                    ₹1,00,000
                  </span>
                  <span className="h-2 w-2 rounded-full bg-[#5ef316]" />
                </div>
                <div className="mt-2 rounded-lg border border-[#1e2024] bg-[#0d0e10] p-1.5">
                  <svg viewBox="0 0 140 60" className="h-14 w-full" aria-hidden="true">
                    {PREVIEW_CANDLES.slice(0, 7).map((c) => (
                      <rect
                        key={`m-${c.x}`}
                        x={c.x - 10}
                        y={Math.max(4, c.yTop * 0.45)}
                        width="7"
                        height={Math.max(6, (c.yBot - c.yTop) * 0.55)}
                        rx="1"
                        fill={c.bull ? '#5ef316' : '#f43f5e'}
                      />
                    ))}
                  </svg>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1 text-[9px] font-bold">
                  <div className="rounded bg-[#5ef316] py-1 text-center text-[#08090a]">
                    Buy
                  </div>
                  <div className="rounded bg-rose-500 py-1 text-center text-white">
                    Sell
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Centered Prominent Parrot Green CTA */}
        <div className="flex justify-center">
          <Link
            href="/register"
            className="tf-btn-emerald inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-sm shadow-xl"
          >
            Open Demo Account
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* SECTION 4 (Image 4): "How to open a free demo account in 3 steps" — Infinite Coverflow Loop */}
      <section className="mx-auto max-w-5xl space-y-10 pb-4">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            <span className="text-[#5ef316]">How to open</span> a free
            <br />
            demo account in 3 steps
          </h2>
        </div>

        {/* Desktop Infinite 3-Card Coverflow Carousel */}
        <div
          className="relative hidden h-[400px] overflow-hidden md:block"
          onMouseLeave={() => setHoveredStep(null)}
        >
          {/* Left & Right Soft Edge Vignettes */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-40 w-24 bg-gradient-to-r from-[#08090a] via-[#08090a]/60 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-40 w-24 bg-gradient-to-l from-[#08090a] via-[#08090a]/60 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-40 h-10 bg-gradient-to-t from-[#08090a] to-transparent"
          />

          {[0, 1, 2].map((idx) => {
            const pos = (idx - highlightedStep + 3) % 3;
            const isCenter = pos === 0;
            const isRight = pos === 1;

            const slotStyle = isCenter
              ? {
                  transform: 'translate3d(-50%, 6px, 0) rotate(0deg) scale(1)',
                  zIndex: 30,
                  opacity: 1,
                }
              : isRight
                ? {
                    transform: 'translate3d(62%, 34px, 0) rotate(6deg) scale(0.92)',
                    zIndex: 20,
                    opacity: 0.45,
                  }
                : {
                    transform: 'translate3d(-162%, 34px, 0) rotate(-6deg) scale(0.92)',
                    zIndex: 10,
                    opacity: 0.45,
                  };

            const href =
              idx === 0 ? '/register' : idx === 1 ? '/skill-hub' : '/order-types';

            return (
              <Link
                key={`cov-${idx}`}
                href={href}
                onMouseEnter={() => setHoveredStep(idx)}
                onClick={(e) => {
                  if (!isCenter) {
                    e.preventDefault();
                    setActiveStep(idx);
                  }
                }}
                style={slotStyle}
                className={`absolute left-1/2 top-2 flex h-[372px] w-[310px] flex-col justify-between overflow-hidden rounded-3xl border px-7 pt-7 text-center transition-all duration-700 ease-in-out ${
                  isCenter
                    ? 'border-[#2f3237] bg-[#16171a] shadow-[0_24px_65px_rgba(0,0,0,0.9)] hover:border-[#5ef316]/60'
                    : 'border-[#1e2023] bg-[#121315] hover:opacity-75'
                }`}
              >
                {isCenter && (
                  <>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#5ef316]/10 to-transparent"
                    />
                    <div aria-hidden="true" className="tf-step-card-sheen" />
                  </>
                )}

                <div className="relative">
                  <div className="font-mono text-xs font-bold text-[#5ef316]">
                    0{idx + 1}
                  </div>
                  <h3
                    className={`mt-2.5 text-[22px] font-bold leading-snug transition-colors duration-500 ${
                      isCenter ? 'text-white' : 'text-slate-300'
                    }`}
                  >
                    {idx === 0
                      ? 'Create a free account on TradeForge'
                      : idx === 1
                        ? 'Switch to paper trading with ₹1,00,000 balance'
                        : 'Pick an asset or bot to start trading'}
                  </h3>
                </div>

                {/* Inner Phone Preview */}
                <div className="relative mx-auto mt-5 w-full max-w-[228px] rounded-t-2xl border border-b-0 border-[#2f3237] bg-[#08090a] p-4 text-left">
                  {idx === 0 && (
                    <>
                      <div className="flex items-center justify-between text-[10px] text-slate-400">
                        <span>9:41</span>
                        <Activity className="h-3 w-3 text-[#5ef316]" />
                      </div>
                      <div className="mt-3 text-xs font-bold text-white">
                        Welcome to TradeForge
                      </div>
                      <div className="mt-2 space-y-2">
                        <div className="rounded-lg border border-[#26282b] bg-[#141517] px-2.5 py-1.5 text-[10px] text-slate-400">
                          trader@email.com
                        </div>
                        <div className="rounded-lg bg-[#5ef316] py-1.5 text-center text-[10px] font-bold text-[#08090a]">
                          Sign up free
                        </div>
                      </div>
                    </>
                  )}

                  {idx === 1 && (
                    <>
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-slate-400">Paper Wallet</span>
                        <span className="rounded bg-[#5ef316]/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#5ef316]">
                          ACTIVE
                        </span>
                      </div>
                      <div className="tabular-nums mt-2 text-base font-extrabold text-white">
                        ₹1,00,000.00
                      </div>
                      <div className="mt-3 flex gap-1.5 text-[9px] font-semibold">
                        <span className="rounded bg-[#181a1d] px-2 py-1 text-[#5ef316]">
                          BTCUSDT
                        </span>
                        <span className="rounded bg-[#181a1d] px-2 py-1 text-slate-300">
                          RELIANCE
                        </span>
                        <span className="rounded bg-[#181a1d] px-2 py-1 text-slate-300">
                          ETH
                        </span>
                      </div>
                    </>
                  )}

                  {idx === 2 && (
                    <>
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-bold text-white">BTCUSDT</span>
                        <span className="font-mono text-[#5ef316]">+2.84%</span>
                      </div>
                      <svg
                        viewBox="0 0 180 42"
                        className="my-2 h-10 w-full"
                        aria-hidden="true"
                      >
                        {PREVIEW_CANDLES.slice(0, 7).map((c) => (
                          <rect
                            key={`s3-${c.x}`}
                            x={c.x - 4}
                            y={Math.max(4, c.yTop * 0.3)}
                            width="8"
                            height={Math.max(6, (c.yBot - c.yTop) * 0.4)}
                            rx="1.5"
                            fill={c.bull ? '#5ef316' : '#f43f5e'}
                          />
                        ))}
                      </svg>
                      <div className="grid grid-cols-2 gap-1.5 text-[10px] font-bold">
                        <div className="rounded bg-[#5ef316] py-1 text-center text-[#08090a]">
                          BUY
                        </div>
                        <div className="rounded bg-rose-500 py-1 text-center text-white">
                          SELL
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </Link>
            );
          })}
        </div>

        {/* Subtle Loop Dots below Desktop Coverflow */}
        <div className="hidden items-center justify-center gap-2 md:flex">
          {[0, 1, 2].map((dot) => (
            <button
              key={`dot-${dot}`}
              type="button"
              aria-label={`Focus step ${dot + 1}`}
              onClick={() => setActiveStep(dot)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                highlightedStep === dot
                  ? 'w-7 bg-[#5ef316]'
                  : 'w-2 bg-[#2c2e33] hover:bg-slate-500'
              }`}
            />
          ))}
        </div>

        {/* Mobile Stacked Cards */}
        <div className="grid grid-cols-1 gap-5 md:hidden">
          {[
            {
              num: '01',
              title: 'Create a free account on TradeForge',
              href: '/register',
              sub: 'Sign up in seconds with Email or Google',
            },
            {
              num: '02',
              title: 'Switch to paper trading with ₹1,00,000 balance',
              href: '/skill-hub',
              sub: 'Instant virtual funds with zero deposit needed',
            },
            {
              num: '03',
              title: 'Pick an asset or bot to start trading',
              href: '/order-types',
              sub: 'Trade crypto & equities or run automated strategies',
            },
          ].map((card) => (
            <Link
              key={card.num}
              href={card.href}
              className="rounded-3xl border border-[#26282b] bg-[#141517] p-6 text-center shadow-lg transition hover:border-[#5ef316]/50"
            >
              <div className="font-mono text-xs font-bold text-[#5ef316]">
                {card.num}
              </div>
              <h3 className="mt-2 text-lg font-bold text-white">
                {card.title}
              </h3>
              <p className="mt-1 text-xs text-slate-400">{card.sub}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Frequently Asked Questions Section */}
      <section id="faq" className="mx-auto max-w-6xl scroll-mt-24 pt-4">
        <FaqAccordion />
      </section>
    </div>
  );
}
