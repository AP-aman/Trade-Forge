'use client';

import Link from 'next/link';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Cpu,
  HelpCircle,
  Layers,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  AnimatedBotsIcon,
  AnimatedChartIcon,
  AnimatedWalletIcon,
} from '@/components/AnimatedIcons';

const BEGINNER_STEPS = [
  {
    step: '01',
    title: 'Claim Free ₹1,00,000 Paper Wallet',
    icon: AnimatedWalletIcon,
    summary:
      'Create a free account with Email or Google Sign-In. You start instantly with ₹1,00,000 virtual funds — zero real-money risk.',
  },
  {
    step: '02',
    title: 'Pick a Market & Watch Live Candles',
    icon: AnimatedChartIcon,
    summary:
      'On the Terminal, pick Crypto (BTCUSDT, ETHUSDT, SOLUSDT) or Equities (RELIANCE, TCS, INFY) and switch 1m, 5m, 15m, 1h, or 1d charts.',
  },
  {
    step: '03',
    title: 'Place Practice Orders Safely',
    icon: Activity,
    summary:
      'Use the right-side Order Ticket to BUY/SELL using quick 25%, 50%, or 100% sizing buttons. Track Open Orders and live P&L anytime.',
  },
  {
    step: '04',
    title: 'Backtest First, Then Turn Auto Bot ON',
    icon: AnimatedBotsIcon,
    summary:
      'In Algo Studio, save a strategy rule, click Run Backtest on 100 past candles to check its report, and toggle Auto Bot ON with 1 click.',
  },
];

const INDICATORS = [
  {
    name: 'SMA (Simple Moving Average Crossover)',
    icon: AnimatedChartIcon,
    rule: 'Fast Window crosses ABOVE Slow Window → BUY · crosses BELOW → SELL',
    plainEnglish:
      'Takes the simple average of recent prices (e.g., last 5 candles) vs older prices (e.g., 20 candles). When the short-term trend climbs past the long-term trend, the bot buys.',
    bestTip: 'Best for beginners on steady trending markets (like 1h / 1d BTC).',
  },
  {
    name: 'EMA (Exponential Moving Average)',
    icon: Activity,
    rule: 'Weighted Fast EMA crosses Slow EMA → BUY / SELL signals',
    plainEnglish:
      'Works just like SMA, except it reacts faster to the newest price moves. Great when markets change direction quickly.',
    bestTip: 'Best for active traders who want earlier crossover entries.',
  },
  {
    name: 'RSI (Relative Strength Index)',
    icon: Cpu,
    rule: 'RSI < 30 (Oversold) → BUY · RSI > 70 (Overbought) → SELL',
    plainEnglish:
      'Scores momentum from 0 to 100. Below 30 suggests heavy panic selling (potential bargain); above 70 suggests overheated buying (good time to book profit).',
    bestTip: 'Great for range-bound sideways crypto or equity swings.',
  },
  {
    name: 'Bollinger Bands',
    icon: Layers,
    rule: 'Price dips below Lower Band → BUY · breaks above Upper Band → SELL',
    plainEnglish:
      'Draws a volatility tunnel around average price using Standard Deviation. Extreme dips outside the bottom band often bounce back toward the middle.',
    bestTip: 'Helps spot over-extended price spikes and pullback entries.',
  },
];

const METRICS = [
  {
    label: 'ROI %',
    meaning: 'Total return percentage on your ₹1,00,000 test capital.',
    goodSign: 'Positive green % (e.g. +12% or higher).',
  },
  {
    label: 'Win Rate %',
    meaning: 'How many trades ended in profit out of total trades simulated.',
    goodSign: '55%–70%+ means most signals succeeded.',
  },
  {
    label: 'Max Drawdown',
    meaning: 'Biggest drop from a peak balance down to a trough.',
    goodSign: 'Lower is safer (under 10% shows steady risk control).',
  },
  {
    label: 'Profit Factor & Sharpe',
    meaning: 'Total profits divided by total losses, adjusted for volatility.',
    goodSign: 'Profit Factor > 1.5 and positive Sharpe ratio.',
  },
];

const FAQS = [
  {
    q: 'Can I lose real money on TradeForge?',
    a: 'No. All wallets, orders, and algo bots run 100% on virtual paper capital starting at ₹1,00,000.',
  },
  {
    q: 'Why does Locked Cash increase on Limit orders?',
    a: 'When you place an OPEN Limit order, TradeForge reserves the required cash so you cannot accidentally double-spend it. Cancelling the order releases it back immediately.',
  },
  {
    q: 'What if my paper balance drops near ₹0 during practice?',
    a: 'You can cancel open orders to free locked funds, sell existing holdings, or ask an Admin to fairly reset your wallet back to ₹1,00,000.',
  },
];

export default function SkillHubPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="mx-auto max-w-6xl space-y-12 py-6">
      {/* Header Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-[#26282b] bg-[#121315] p-6 sm:p-10">
        <div
          aria-hidden="true"
          className="aurora-rays pointer-events-none absolute inset-x-0 top-0 h-44 opacity-80"
        />
        <div className="relative">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition hover:text-[#5ef316]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>

          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#5ef316]/35 bg-[#5ef316]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#5ef316]">
            <BookOpen className="h-3.5 w-3.5" />
            TradeForge Skill Hub
          </div>

          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Beginner&apos;s Guide: How to Trade &amp; Automate Bots
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
            New to trading or algo strategies? Follow these 4 simple steps to
            read charts, place risk-free orders, test strategy rules on past
            candles, and turn on your first auto bot.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href={isAuthenticated ? '/strategies' : '/register'}
              className="tf-btn-emerald inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs"
            >
              {isAuthenticated
                ? 'Launch Algo Studio'
                : 'Start Practicing Free'}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/order-types"
              className="rounded-full border border-[#2a2c30] bg-[#181a1d] px-5 py-2.5 text-xs font-semibold text-white transition hover:border-[#5ef316]/50"
            >
              Learn Order Types
            </Link>
          </div>
        </div>
      </section>

      {/* Step-by-Step Workflow */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-white">
            4-Step Beginner Workflow
          </h2>
          <p className="text-xs text-slate-400">
            From your very first login to automating strategies safely
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BEGINNER_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="tf-card flex flex-col p-5">
                <div className="flex items-center justify-between">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#2a2c30] bg-[#181a1d] text-[#5ef316]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="font-mono text-xs font-bold text-[#5ef316]">
                    STEP {item.step}
                  </span>
                </div>
                <h3 className="mt-4 text-sm font-bold text-white">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                  {item.summary}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4 Indicators Explained Simply */}
      <section id="indicators" className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-white">
            Technical Indicators &amp; Strategy Rules Explained
          </h2>
          <p className="text-xs text-slate-400">
            TradeForge supports 4 classic quantitative indicators inside Algo
            Studio — here is what each one actually does
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {INDICATORS.map((ind) => {
            const Icon = ind.icon;
            return (
              <article key={ind.name} className="tf-card p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#2a2c30] bg-[#181a1d] text-[#5ef316]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="text-base font-bold text-white">{ind.name}</h3>
                </div>

                <div className="mt-3 rounded-xl border border-[#5ef316]/30 bg-[#5ef316]/10 px-3 py-2 font-mono text-[11px] font-semibold text-[#8bff4d]">
                  {ind.rule}
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-300">
                  {ind.plainEnglish}
                </p>

                <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-400">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#5ef316]" />
                  <span>{ind.bestTip}</span>
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* Reading a Backtest Report */}
      <section id="backtest-metrics" className="tf-card p-6">
        <h2 className="text-base font-bold text-white">
          How to Read Your Backtest Report
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Always run a backtest before activating a live bot — check these 4
          numbers:
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {METRICS.map((m) => (
            <div
              key={m.label}
              className="rounded-xl border border-[#242629] bg-[#0b0c0e] p-4"
            >
              <div className="font-mono text-xs font-bold text-[#5ef316]">
                {m.label}
              </div>
              <p className="mt-1.5 text-xs text-slate-300">{m.meaning}</p>
              <p className="mt-2 text-[11px] text-slate-400">
                <strong className="text-slate-200">Target:</strong> {m.goodSign}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Beginner Wallet & Paper Trading FAQ */}
      <section id="wallet-faq" className="tf-card space-y-4 p-6">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-4 w-4 text-[#5ef316]" />
          <h2 className="text-base font-bold text-white">
            Paper Wallet &amp; Beginner FAQ
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {FAQS.map((item) => (
            <div
              key={item.q}
              className="rounded-xl border border-[#242629] bg-[#0b0c0e] p-4"
            >
              <h3 className="text-xs font-bold text-white">{item.q}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                {item.a}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
