'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Sparkles } from 'lucide-react';
import { usePriceStream } from '@/hooks/usePriceStream';
import { formatPrice } from '@/lib/format';
import { SpotlightCard } from '@/components/SpotlightCard';
import {
  AnimatedBotsIcon,
  AnimatedChartIcon,
  AnimatedWalletIcon,
} from '@/components/AnimatedIcons';

const CANDLE_SETS = {
  BTCUSDT: {
    fallback: '49642.50',
    candles: [
      { x: 24, yTop: 54, yBot: 92, wickTop: 38, wickBot: 110, bull: true, o: '48,910', h: '49,420', l: '48,680', c: '49,290' },
      { x: 64, yTop: 46, yBot: 82, wickTop: 30, wickBot: 96, bull: true, o: '49,290', h: '49,640', l: '49,120', c: '49,540' },
      { x: 104, yTop: 52, yBot: 88, wickTop: 40, wickBot: 104, bull: false, o: '49,540', h: '49,600', l: '48,980', c: '49,160' },
      { x: 144, yTop: 60, yBot: 126, wickTop: 48, wickBot: 138, bull: false, o: '49,160', h: '49,280', l: '48,410', c: '48,590' },
      { x: 184, yTop: 84, yBot: 126, wickTop: 66, wickBot: 138, bull: true, o: '48,590', h: '49,190', l: '48,480', c: '49,080' },
      { x: 224, yTop: 94, yBot: 116, wickTop: 82, wickBot: 134, bull: false, o: '49,080', h: '49,210', l: '48,740', c: '48,890' },
      { x: 264, yTop: 92, yBot: 112, wickTop: 84, wickBot: 122, bull: true, o: '48,890', h: '49,710', l: '48,850', c: '49,642' },
    ],
  },
  RELIANCE: {
    fallback: '2984.50',
    candles: [
      { x: 24, yTop: 88, yBot: 118, wickTop: 74, wickBot: 130, bull: true, o: '2,912', h: '2,945', l: '2,898', c: '2,938' },
      { x: 64, yTop: 72, yBot: 102, wickTop: 60, wickBot: 112, bull: true, o: '2,938', h: '2,964', l: '2,930', c: '2,955' },
      { x: 104, yTop: 76, yBot: 98, wickTop: 64, wickBot: 108, bull: false, o: '2,955', h: '2,968', l: '2,934', c: '2,940' },
      { x: 144, yTop: 58, yBot: 86, wickTop: 46, wickBot: 96, bull: true, o: '2,940', h: '2,979', l: '2,938', c: '2,971' },
      { x: 184, yTop: 48, yBot: 74, wickTop: 36, wickBot: 86, bull: true, o: '2,971', h: '2,994', l: '2,962', c: '2,985' },
      { x: 224, yTop: 54, yBot: 76, wickTop: 44, wickBot: 88, bull: false, o: '2,985', h: '2,990', l: '2,960', c: '2,968' },
      { x: 264, yTop: 40, yBot: 64, wickTop: 28, wickBot: 76, bull: true, o: '2,968', h: '2,998', l: '2,964', c: '2,984' },
    ],
  },
  SOLUSDT: {
    fallback: '148.80',
    candles: [
      { x: 24, yTop: 96, yBot: 122, wickTop: 84, wickBot: 134, bull: false, o: '142.4', h: '143.2', l: '139.8', c: '140.5' },
      { x: 64, yTop: 82, yBot: 110, wickTop: 70, wickBot: 120, bull: true, o: '140.5', h: '144.0', l: '140.1', c: '143.4' },
      { x: 104, yTop: 64, yBot: 94, wickTop: 52, wickBot: 102, bull: true, o: '143.4', h: '146.2', l: '142.8', c: '145.6' },
      { x: 144, yTop: 72, yBot: 96, wickTop: 62, wickBot: 108, bull: false, o: '145.6', h: '146.0', l: '143.5', c: '144.2' },
      { x: 184, yTop: 52, yBot: 80, wickTop: 40, wickBot: 90, bull: true, o: '144.2', h: '147.8', l: '144.0', c: '147.1' },
      { x: 224, yTop: 44, yBot: 68, wickTop: 34, wickBot: 78, bull: true, o: '147.1', h: '149.4', l: '146.5', c: '148.3' },
      { x: 264, yTop: 36, yBot: 60, wickTop: 26, wickBot: 70, bull: true, o: '148.3', h: '150.1', l: '147.9', c: '148.8' },
    ],
  },
};

const STRATEGY_PRESETS = {
  SMA: {
    title: 'SMA Cross · 95%',
    pnl: '+₹1,840.00',
    winRate: '68%',
    path: 'M 18 44 L 45 48 L 72 32 L 96 42 L 122 24 L 154 28 L 182 36 L 210 18 L 242 12',
    endY: 12,
  },
  EMA: {
    title: 'EMA Fast Cross',
    pnl: '+₹2,170.00',
    winRate: '71%',
    path: 'M 18 48 L 44 38 L 70 40 L 98 22 L 130 26 L 160 16 L 190 22 L 218 10 L 242 8',
    endY: 8,
  },
  RSI: {
    title: 'RSI Oversold < 30',
    pnl: '+₹2,620.00',
    winRate: '74%',
    path: 'M 18 50 L 42 54 L 74 36 L 102 38 L 134 20 L 162 18 L 188 12 L 216 14 L 242 6',
    endY: 6,
  },
  BB: {
    title: 'Bollinger Lower Band',
    pnl: '+₹1,490.00',
    winRate: '64%',
    path: 'M 18 42 L 48 44 L 78 38 L 108 32 L 138 34 L 168 24 L 196 26 L 222 18 L 242 16',
    endY: 16,
  },
};

const ASSET_TILES = [
  { label: 'BTC', accent: 'bg-amber-500/20 text-amber-300 border-amber-500/35', info: 'Bitcoin / USDT · 24/7 Binance live feed' },
  { label: 'ETH', accent: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/35', info: 'Ethereum / USDT · High-liquidity crypto pair' },
  { label: 'SOL', accent: 'bg-[#5ef316]/20 text-[#5ef316] border-[#5ef316]/40', info: 'Solana / USDT · Fast momentum price ticks' },
  { label: 'REL', accent: 'bg-sky-500/20 text-sky-300 border-sky-500/35', info: 'RELIANCE (NSE) · Indian equity paper feed' },
  { label: 'TCS', accent: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/35', info: 'TCS (NSE) · IT services equity simulation' },
  { label: 'INFY', accent: 'bg-blue-500/20 text-blue-300 border-blue-500/35', info: 'INFY (NSE) · Indian large-cap stock feed' },
  { label: 'SMA', accent: 'bg-[#5ef316]/15 text-[#8bff4d] border-[#5ef316]/35', info: 'SMA Crossover · Trend confirmation rule' },
  { label: 'EMA', accent: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/35', info: 'EMA Crossover · Fast-reacting trend average' },
  { label: 'RSI', accent: 'bg-purple-500/20 text-purple-300 border-purple-500/35', info: 'RSI < 30 BUY / > 70 SELL momentum bot' },
  { label: 'BB', accent: 'bg-rose-500/20 text-rose-300 border-rose-500/35', info: 'Bollinger Bands · Volatility breakout bands' },
  { label: 'LMT', accent: 'bg-amber-500/15 text-amber-200 border-amber-500/30', info: 'Limit Order · Locks cash until price matches' },
  { label: 'SL/TP', accent: 'bg-[#5ef316]/15 text-[#5ef316] border-[#5ef316]/35', info: 'Stop-Loss & Take-Profit auto protection' },
];

export default function BentoFeatureShowcase() {
  const { pricesBySymbol } = usePriceStream();
  const [chartAsset, setChartAsset] = useState('BTCUSDT');
  const [hoverIdx, setHoverIdx] = useState(null);
  const [strategyTab, setStrategyTab] = useState('SMA');
  const [selectedTile, setSelectedTile] = useState(ASSET_TILES[0]);
  const [tickPulse, setTickPulse] = useState(false);
  const prevPriceRef = useRef(null);

  const chartData = CANDLE_SETS[chartAsset] || CANDLE_SETS.BTCUSDT;
  const liveTick = pricesBySymbol?.[chartAsset];
  const liveTagPrice = formatPrice(liveTick?.price || chartData.fallback);

  useEffect(() => {
    if (!liveTick?.price) return undefined;
    if (prevPriceRef.current && prevPriceRef.current !== liveTick.price) {
      setTickPulse(true);
      const t = window.setTimeout(() => setTickPulse(false), 550);
      prevPriceRef.current = liveTick.price;
      return () => window.clearTimeout(t);
    }
    prevPriceRef.current = liveTick.price;
    return undefined;
  }, [liveTick?.price]);

  const activeStrategy = STRATEGY_PRESETS[strategyTab];
  const hoveredCandle = hoverIdx !== null ? chartData.candles[hoverIdx] : null;

  return (
    <>
      {/* 4 Key Capability Pillars with Cursor Spotlight */}
      <section id="features" className="mx-auto max-w-5xl">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SpotlightCard className="tf-card p-5 transition hover:border-emerald-500/40">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-[#5ef316] ring-1 ring-emerald-500/30">
              <AnimatedChartIcon className="h-4 w-4" />
            </div>
            <h2 className="mt-3.5 text-sm font-bold text-white">
              Live Market Prices
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Stream real-time crypto &amp; equity price ticks and interactive
              candlestick charts without delays.
            </p>
          </SpotlightCard>

          <SpotlightCard className="tf-card p-5 transition hover:border-emerald-500/40">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-[#5ef316] ring-1 ring-emerald-500/30">
              <AnimatedWalletIcon className="h-4 w-4" />
            </div>
            <h2 className="mt-3.5 text-sm font-bold text-white">
              Protected Virtual Wallet
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Exact balance tracking, live P&amp;L analytics, and a complete
              trade history passbook.
            </p>
          </SpotlightCard>

          <SpotlightCard
            id="algo-quant"
            className="tf-card p-5 transition hover:border-emerald-500/40"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-[#5ef316] ring-1 ring-emerald-500/30">
              <AnimatedChartIcon className="h-4 w-4" />
            </div>
            <h2 className="mt-3.5 text-sm font-bold text-white">
              Strategy Backtesting
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Test SMA, EMA, RSI &amp; Bollinger rules on past market data with
              ROI, win rate, and risk reports.
            </p>
          </SpotlightCard>

          <SpotlightCard className="tf-card p-5 transition hover:border-emerald-500/40">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-[#5ef316] ring-1 ring-emerald-500/30">
              <AnimatedBotsIcon className="h-4 w-5" />
            </div>
            <h2 className="mt-3.5 text-sm font-bold text-white">
              1-Click Auto Trading
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Activate verified strategies to automate buy &amp; sell orders
              with instant execution alerts.
            </p>
          </SpotlightCard>
        </div>
      </section>

      {/* Bento Grid: Why Choose TradeForge */}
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

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Left Column Stack */}
          <div className="flex flex-col gap-5">
            {/* Bento 1: ₹1,00,000 Virtual Funds */}
            <SpotlightCard className="flex flex-col justify-between rounded-3xl border border-[#26282b] bg-[#141517] px-6 pt-7 text-center shadow-xl">
              <div>
                <h3 className="text-xl font-bold text-white">
                  ₹1,00,000 in virtual funds
                </h3>
                <p className="mt-1.5 text-xs text-slate-400">
                  Practice 24/7 with no deposit or payment details
                </p>
              </div>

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

                  <rect x="26" y="102" width="76" height="54" rx="12" fill="url(#coinEdge)" />
                  <ellipse cx="64" cy="102" rx="38" ry="11" fill="url(#coinGold)" />
                  <ellipse cx="64" cy="120" rx="38" ry="9" fill="none" stroke="#92400e" strokeWidth="1.5" />
                  <ellipse cx="64" cy="136" rx="38" ry="9" fill="none" stroke="#92400e" strokeWidth="1.5" />

                  <rect x="218" y="96" width="76" height="60" rx="12" fill="url(#coinEdge)" />
                  <ellipse cx="256" cy="96" rx="38" ry="11" fill="url(#coinGold)" />
                  <ellipse cx="256" cy="115" rx="38" ry="9" fill="none" stroke="#92400e" strokeWidth="1.5" />
                  <ellipse cx="256" cy="133" rx="38" ry="9" fill="none" stroke="#92400e" strokeWidth="1.5" />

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
            </SpotlightCard>

            {/* Bento 3: Interactive Strategy Testing Card */}
            <SpotlightCard className="flex flex-1 flex-col justify-between rounded-3xl border border-[#26282b] bg-[#141517] p-6 text-center shadow-xl">
              <div>
                <h3 className="text-xl font-bold text-white">
                  Strategy testing
                </h3>
                <p className="mx-auto mt-1.5 max-w-xs text-xs leading-relaxed text-slate-400">
                  Switch indicators below to compare simulated equity curves &amp;
                  win rates before turning Auto Bots ON
                </p>
              </div>

              <div className="mt-5 rounded-2xl border border-[#26282b] bg-[#0b0c0d] p-4 text-left">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex gap-1 rounded-lg bg-[#141618] p-0.5">
                    {Object.keys(STRATEGY_PRESETS).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setStrategyTab(key)}
                        className={`rounded-md px-2.5 py-1 font-mono text-[10px] font-bold transition ${
                          strategyTab === key
                            ? 'bg-[#5ef316] text-[#08090a]'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {key}
                      </button>
                    ))}
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-slate-300">
                    Win: <strong className="text-white">{activeStrategy.winRate}</strong>
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#5ef316]/15 text-[#5ef316]">
                      <AnimatedBotsIcon className="h-4 w-5" />
                    </div>
                    <div>
                      <div className="font-semibold text-white">
                        {activeStrategy.title}
                      </div>
                      <div className="tabular-nums text-[11px] font-bold text-white">
                        ₹10,000.00 <span className="text-[#5ef316]">↑</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-slate-400">1d backtest</div>
                    <div className="tabular-nums text-xs font-bold text-[#5ef316]">
                      {activeStrategy.pnl}
                    </div>
                  </div>
                </div>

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
                      d={activeStrategy.path}
                      fill="none"
                      stroke="#5ef316"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="transition-all duration-300"
                    />
                    <circle cx="18" cy="44" r="4.5" fill="#5ef316" />
                    <circle cx="242" cy={activeStrategy.endY} r="4" fill="#ffffff" />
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
            </SpotlightCard>
          </div>

          {/* Right Column Stack */}
          <div className="flex flex-col gap-5">
            {/* Bento 2: Real Market Conditions with Interactive Asset Switcher & Hover OHLC */}
            <SpotlightCard className="flex flex-1 flex-col justify-between rounded-3xl border border-[#26282b] bg-[#141517] px-6 pt-7 text-center shadow-xl">
              <div>
                <h3 className="text-xl font-bold text-white">
                  Real market conditions
                </h3>
                <p className="mt-1.5 text-xs text-slate-400">
                  Hover candles for OHLC depth &amp; switch live instruments
                </p>

                <div className="mt-3 inline-flex gap-1 rounded-xl border border-[#26282b] bg-[#0b0c0d] p-1">
                  {Object.keys(CANDLE_SETS).map((sym) => (
                    <button
                      key={sym}
                      type="button"
                      onClick={() => setChartAsset(sym)}
                      className={`rounded-lg px-2.5 py-1 font-mono text-[10px] font-bold transition ${
                        chartAsset === sym
                          ? 'bg-[#5ef316] text-[#08090a]'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {sym}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative mt-4 pb-4">
                <div className="mb-1 h-4 font-mono text-[10px] text-slate-300">
                  {hoveredCandle ? (
                    <span className="inline-flex items-center gap-3 rounded-md bg-[#0b0c0d]/90 px-2.5 py-0.5 border border-[#2a2c30]">
                      <span>O {hoveredCandle.o}</span>
                      <span className="text-[#5ef316]">H {hoveredCandle.h}</span>
                      <span className="text-rose-400">L {hoveredCandle.l}</span>
                      <span className="font-bold text-white">C {hoveredCandle.c}</span>
                    </span>
                  ) : (
                    <span className="text-slate-500">
                      Hover any candlestick to inspect OHLC
                    </span>
                  )}
                </div>

                <svg
                  viewBox="0 0 360 155"
                  className="h-44 w-full"
                  aria-label="Live interactive candlestick ticks"
                  onMouseLeave={() => setHoverIdx(null)}
                >
                  <line x1="0" y1="35" x2="360" y2="35" stroke="#222427" />
                  <line x1="0" y1="75" x2="360" y2="75" stroke="#222427" />
                  <line x1="0" y1="115" x2="360" y2="115" stroke="#222427" />

                  {chartData.candles.map((c, idx) => {
                    const color = c.bull ? '#5ef316' : '#f43f5e';
                    const active = hoverIdx === idx;
                    return (
                      <g
                        key={`${chartAsset}-${c.x}`}
                        tabIndex={0}
                        role="button"
                        aria-label={`${chartAsset} candle ${idx + 1}: Open ${c.o}, High ${c.h}, Low ${c.l}, Close ${c.c}`}
                        className="cursor-crosshair outline-none"
                        onMouseEnter={() => setHoverIdx(idx)}
                        onFocus={() => setHoverIdx(idx)}
                        onClick={() => setHoverIdx(idx)}
                      >
                        {active && (
                          <line
                            x1={c.x}
                            y1="8"
                            x2={c.x}
                            y2="148"
                            stroke="#5ef316"
                            strokeOpacity="0.45"
                            strokeDasharray="3 3"
                          />
                        )}
                        <rect x={c.x - 16} y="0" width="32" height="155" fill="transparent" />
                        <line
                          x1={c.x}
                          y1={c.wickTop}
                          x2={c.x}
                          y2={c.wickBot}
                          stroke={color}
                          strokeWidth={active ? '3.5' : '2.5'}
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

                  <line
                    x1="0"
                    y1={chartAsset === 'BTCUSDT' ? 100 : chartAsset === 'RELIANCE' ? 52 : 48}
                    x2="282"
                    y2={chartAsset === 'BTCUSDT' ? 100 : chartAsset === 'RELIANCE' ? 52 : 48}
                    stroke="#3f434a"
                    strokeDasharray="3 3"
                  />
                  <circle
                    cx="264"
                    cy={chartAsset === 'BTCUSDT' ? 100 : chartAsset === 'RELIANCE' ? 52 : 48}
                    r={tickPulse ? '12' : '9'}
                    fill="rgba(94, 243, 22, 0.25)"
                  />
                  <circle
                    cx="264"
                    cy={chartAsset === 'BTCUSDT' ? 100 : chartAsset === 'RELIANCE' ? 52 : 48}
                    r="4"
                    fill="#ffffff"
                  />

                  <rect
                    x="278"
                    y={chartAsset === 'BTCUSDT' ? 85 : chartAsset === 'RELIANCE' ? 37 : 33}
                    width="76"
                    height="28"
                    rx="14"
                    fill={tickPulse ? '#5ef316' : '#ffffff'}
                    className="transition-colors duration-300"
                  />
                  <text
                    x="316"
                    y={chartAsset === 'BTCUSDT' ? 103 : chartAsset === 'RELIANCE' ? 55 : 51}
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
            </SpotlightCard>

            {/* Bento 4: Multi-Asset Interactive Tiles */}
            <SpotlightCard className="rounded-3xl border border-[#26282b] bg-[#141517] px-6 pb-6 pt-7 text-center shadow-xl">
              <div>
                <h3 className="text-xl font-bold text-white">
                  Crypto &amp; Indian Equities
                </h3>
                <p className="mx-auto mt-1.5 max-w-xs text-xs leading-relaxed text-slate-400">
                  Click or hover any asset or quant rule below to inspect live setup
                </p>
              </div>

              <div className="relative mt-5 grid grid-cols-4 gap-2.5 sm:grid-cols-6">
                {ASSET_TILES.map((tile) => {
                  const selected = selectedTile.label === tile.label;
                  return (
                    <button
                      key={tile.label}
                      type="button"
                      onMouseEnter={() => setSelectedTile(tile)}
                      onClick={() => setSelectedTile(tile)}
                      className={`flex h-11 items-center justify-center rounded-xl border font-mono text-[11px] font-bold shadow-md transition hover:scale-105 ${tile.accent} ${
                        selected ? 'ring-2 ring-[#5ef316]/80' : ''
                      }`}
                    >
                      {tile.label}
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 rounded-xl border border-[#25282c] bg-[#0b0c0d] px-3 py-2 font-mono text-[11px] text-slate-300">
                <span className="font-bold text-[#5ef316]">{selectedTile.label}:</span>{' '}
                {selectedTile.info}
              </div>
            </SpotlightCard>
          </div>
        </div>
      </section>
    </>
  );
}
