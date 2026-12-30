'use client';

import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Lock,
  ShieldAlert,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const ORDER_GUIDES = [
  {
    id: 'market',
    badge: 'FASTEST',
    title: 'Market Order',
    tagline: 'Buy or sell right now at the live price',
    icon: Zap,
    accentClass: 'border-[#5ef316]/35 bg-[#5ef316]/10 text-[#5ef316]',
    description:
      'A Market Order executes immediately using the current live market price on your chart. You do not need to enter a target price — just enter your quantity and click BUY or SELL.',
    exampleTitle: 'Real Example (Buying BTCUSDT)',
    exampleSteps: [
      'BTCUSDT live price is ₹42,00,000.',
      'You pick MARKET and enter quantity 0.01 BTC (cost: ₹42,000).',
      'Click BUY → Order fills instantly, 0.01 BTC moves into Holdings, and ₹42,000 deducts from Available Cash.',
    ],
    bestFor: 'Entering or exiting immediately without waiting.',
  },
  {
    id: 'limit',
    badge: 'AUTO TARGET',
    title: 'Limit Order',
    tagline: 'Pick your exact price — auto-fills when reached',
    icon: Clock,
    accentClass: 'border-[#5ef316]/35 bg-[#5ef316]/10 text-[#5ef316]',
    description:
      'A Limit Order lets you wait patiently for a better price. Use LIMIT BUY below the current price to buy cheaper, or LIMIT SELL above the current price to sell higher.',
    exampleTitle: 'Real Example (Waiting for a Dip)',
    exampleSteps: [
      'BTCUSDT is currently ₹42,00,000, but you only want to buy at ₹40,00,000.',
      'Place a LIMIT BUY @ ₹40,00,000 → status stays OPEN and your cash is safely reserved in Locked Cash.',
      'Whenever a live price tick drops to ₹40,00,000 or lower, TradeForge auto-fills the trade for you.',
    ],
    bestFor: 'Buying dips or selling rallies without staring at the screen.',
  },
  {
    id: 'stop-loss',
    badge: 'RISK SHIELD',
    title: 'Stop-Loss Order',
    tagline: 'Automatically exit if price drops to protect capital',
    icon: ShieldAlert,
    accentClass: 'border-rose-500/35 bg-rose-500/10 text-rose-300',
    description:
      'A Stop-Loss Order protects you from big losses. You set a safety trigger price below your entry — if the market falls there, TradeForge sells automatically.',
    exampleTitle: 'Real Example (Capping Downside)',
    exampleSteps: [
      'You hold 10 RELIANCE shares bought at ₹2,800 each.',
      'You place a STOP LOSS SELL @ ₹2,700 so your loss stays capped near ₹100/share.',
      'If RELIANCE slides to ₹2,700, your Stop-Loss triggers automatically to safeguard remaining funds.',
    ],
    bestFor: 'Controlling downside risk while trading volatile assets.',
  },
  {
    id: 'take-profit',
    badge: 'PROFIT LOCK',
    title: 'Take-Profit Order',
    tagline: 'Book profits automatically at your upside goal',
    icon: TrendingUp,
    accentClass: 'border-[#5ef316]/35 bg-[#5ef316]/10 text-[#5ef316]',
    description:
      'A Take-Profit Order locks in your gains automatically when the market moves in your favor and hits your profit target price.',
    exampleTitle: 'Real Example (Target Booking)',
    exampleSteps: [
      'You bought 1 ETHUSDT at ₹2,00,000 and want +10% profit.',
      'Place a TAKE PROFIT SELL @ ₹2,20,000.',
      'As soon as live price climbs to ₹2,20,000 or above, TradeForge closes your position and credits profit to Available Cash.',
    ],
    bestFor: 'Securing planned gains before prices pull back.',
  },
];

const QUICK_COMPARE = [
  {
    type: 'Market',
    goal: 'Enter / exit right now',
    timing: 'Instant (milliseconds)',
    cashState: 'Deducted immediately',
  },
  {
    type: 'Limit',
    goal: 'Buy cheaper or sell higher',
    timing: 'Waits OPEN until target hits',
    cashState: 'Reserved safely in Locked Cash',
  },
  {
    type: 'Stop-Loss',
    goal: 'Cut losses if price drops',
    timing: 'Waits OPEN until drop trigger',
    cashState: 'Asset reserved until triggered',
  },
  {
    type: 'Take-Profit',
    goal: 'Lock in target profit',
    timing: 'Waits OPEN until profit trigger',
    cashState: 'Asset reserved until triggered',
  },
];

export default function OrderTypesPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="mx-auto max-w-6xl space-y-10 py-6">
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
            Beginner Order Manual
          </div>

          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            How Order Types Work in TradeForge
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
            Every trade starts in the Order Ticket on the Terminal. Learn when
            to use Market, Limit, Stop-Loss, and Take-Profit orders with clear
            step-by-step examples before spending virtual capital.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href={isAuthenticated ? '/' : '/register'}
              className="tf-btn-emerald inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs"
            >
              {isAuthenticated
                ? 'Practice on Terminal'
                : 'Try Free with ₹1,00,000'}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/skill-hub"
              className="rounded-full border border-[#2a2c30] bg-[#181a1d] px-5 py-2.5 text-xs font-semibold text-white transition hover:border-[#5ef316]/50"
            >
              Open Skill Hub Guide
            </Link>
          </div>
        </div>
      </section>

      {/* 4 Detailed Order Type Cards */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {ORDER_GUIDES.map((order) => {
          const Icon = order.icon;
          return (
            <article
              key={order.id}
              id={order.id}
              className="tf-card flex flex-col justify-between p-6"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#2a2c30] bg-[#181a1d] text-[#5ef316]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-lg font-bold text-white">
                        {order.title}
                      </h2>
                      <p className="text-xs text-slate-400">{order.tagline}</p>
                    </div>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${order.accentClass}`}
                  >
                    {order.badge}
                  </span>
                </div>

                <p className="mt-4 text-xs leading-relaxed text-slate-300">
                  {order.description}
                </p>

                <div className="mt-4 rounded-2xl border border-[#242629] bg-[#0b0c0e] p-4">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#5ef316]">
                    {order.exampleTitle}
                  </div>
                  <ul className="mt-2 space-y-1.5 text-xs text-slate-300">
                    {order.exampleSteps.map((step) => (
                      <li key={step} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5ef316]" />
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#222427] pt-3 text-[11px] text-slate-400">
                <span>
                  <strong className="text-slate-200">Best for:</strong>{' '}
                  {order.bestFor}
                </span>
              </div>
            </article>
          );
        })}
      </section>

      {/* Quick Decision Comparison Table */}
      <section className="tf-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white">
              Quick Cheat-Sheet: Which Order Should Beginners Pick?
            </h2>
            <p className="text-xs text-slate-400">
              Compare how each order triggers and handles your paper wallet
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2a2c30] bg-[#181a1d] px-3 py-1 text-[11px] text-slate-300">
            <Lock className="h-3 w-3 text-[#5ef316]" />
            Cancel OPEN orders anytime to release Locked Cash
          </span>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#242629] text-[11px] uppercase text-slate-400">
                <th className="pb-2.5">Order Type</th>
                <th className="pb-2.5">Your Goal</th>
                <th className="pb-2.5">When It Executes</th>
                <th className="pb-2.5">Wallet Effect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#202226]">
              {QUICK_COMPARE.map((row) => (
                <tr key={row.type} className="hover:bg-[#181a1d]/70">
                  <td className="py-3 font-bold text-[#5ef316]">{row.type}</td>
                  <td className="py-3 text-slate-200">{row.goal}</td>
                  <td className="py-3 text-slate-300">{row.timing}</td>
                  <td className="py-3 text-slate-400">{row.cashState}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
