'use client';

import Link from 'next/link';
import {
  ArrowRight,
  Bot,
  CandlestickChart,
  Layers,
  LineChart,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { usePriceStream } from '@/hooks/usePriceStream';
import { formatPercent, formatPrice, isNegative, isPositive } from '@/lib/format';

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

export default function LandingShowcase() {
  const { priceList } = usePriceStream();

  return (
    <div className="space-y-16 pb-4">
      {/* Live Market Ticker Strip (Obsidian Matte) */}
      <section
        id="markets"
        className="overflow-x-auto rounded-xl border border-[#232528] bg-[#0c0d0e]/95 py-2.5"
      >
        <div className="mx-auto flex min-w-max items-center justify-center gap-6 px-4 text-xs">
          {priceList.length === 0 ? (
            <span className="text-slate-400">
              Streaming BTCUSDT · ETHUSDT · SOLUSDT · RELIANCE · TCS · INFY live feeds...
            </span>
          ) : (
            priceList.map((tick) => {
              const pos = isPositive(tick.changePercent24h);
              const neg = isNegative(tick.changePercent24h);
              return (
                <div key={tick.symbol} className="flex items-center gap-2">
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
            })
          )}
        </div>
      </section>

      {/* Editorial Hero with Emerald Aurora Rays */}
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
    </div>
  );
}
