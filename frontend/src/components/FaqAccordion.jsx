'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronDown, HelpCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export const FAQ_ITEMS = [
  {
    id: 'real-money',
    tag: 'Safety',
    q: 'Is any real money or bank deposit required on TradeForge?',
    a: 'No. Every account starts with ₹1,00,000 in virtual INR paper capital tracked with Decimal128 precision in an ACID-safe ledger. All charts, manual orders, and algo bots are 100% risk-free.',
  },
  {
    id: 'live-data',
    tag: 'Market Data',
    q: 'Where do live Crypto and Indian stock prices come from?',
    a: 'Crypto pairs (BTCUSDT, ETHUSDT, SOLUSDT) and equities (RELIANCE, TCS, INFY) stream via Binance WebSockets and market data adapters, backed by Redis pub/sub and a circuit-breaker feed so quotes stay active 24/7.',
  },
  {
    id: 'order-types',
    tag: 'Orders',
    q: 'How do Market, Limit, Stop-Loss, and Take-Profit orders work?',
    a: 'Market orders execute immediately at the live market price. Limit orders reserve locked cash and wait on Redis/BullMQ workers until your target price triggers. Stop-Loss and Take-Profit automate protective exits.',
  },
  {
    id: 'locked-cash',
    tag: 'Wallet',
    q: 'Why does Locked Cash increase when I place a Limit BUY order?',
    a: 'To prevent accidental double-spending, open Limit BUY orders reserve the required ₹ capital inside Locked Cash until filled. Cancelling an open order unlocks those funds back into Available Cash instantly.',
  },
  {
    id: 'algo-backtest',
    tag: 'Quant Bots',
    q: 'How do Algo Studio Bots and Historical Backtesting work?',
    a: 'Pick SMA Crossover, EMA Crossover, RSI Momentum, or Bollinger Bands, click Run Backtest across 100 past candles to inspect ROI %, Win Rate, Max Drawdown, and Sharpe Ratio, then toggle the automated paper bot ON with 1 click.',
  },
  {
    id: 'auth-reset',
    tag: 'Account',
    q: 'How do I sign in, and can my ₹1,00,000 paper wallet be reset?',
    a: 'Sign up or log in with Email/Password or Continue with Google (OAuth 2.0) to receive your starter wallet automatically. If your practice balance drops low, cancel open orders or request an Admin Governance fair reset back to ₹1,00,000.',
  },
];

export default function FaqAccordion({ compact = false }) {
  const { isAuthenticated } = useAuth();
  const [openId, setOpenId] = useState(FAQ_ITEMS[0].id);

  const toggleItem = (id) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="space-y-8">
      {!compact && (
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2.5">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#5ef316]/35 bg-[#5ef316]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#5ef316]">
              <HelpCircle className="h-3.5 w-3.5" />
              FAQ &amp; Help
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Frequently Asked Questions
            </h2>
            <p className="max-w-2xl text-sm text-slate-400">
              Everything you need to know about paper trading capital, live price
              feeds, order matching, and automated quant bots.
            </p>
          </div>

          <Link
            href={isAuthenticated ? '/skill-hub' : '/register'}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#2c2e33] bg-[#141517] px-4 py-2 text-xs font-semibold text-white transition hover:border-[#5ef316]/60 hover:text-[#5ef316]"
          >
            <span>{isAuthenticated ? 'Open Skill Hub' : 'Start Free Demo'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-3.5 md:grid-cols-2">
        {FAQ_ITEMS.map((item) => {
          const isOpen = openId === item.id;
          return (
            <div
              key={item.id}
              className={`rounded-2xl border transition duration-200 ${
                isOpen
                  ? 'border-[#5ef316]/55 bg-[#131713] shadow-[0_10px_30px_rgba(94,243,22,0.08)]'
                  : 'border-[#242629] bg-[#111214] hover:border-[#34373c]'
              }`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggleItem(item.id)}
                className="flex w-full items-start justify-between gap-3 p-5 text-left"
              >
                <div className="space-y-1.5">
                  <span className="inline-block rounded-md bg-[#5ef316]/12 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5ef316]">
                    {item.tag}
                  </span>
                  <h3 className="text-sm font-bold leading-snug text-white sm:text-[15px]">
                    {item.q}
                  </h3>
                </div>

                <span
                  className={`mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition ${
                    isOpen
                      ? 'border-[#5ef316]/60 bg-[#5ef316] text-[#08090a]'
                      : 'border-[#2c2e33] bg-[#181a1d] text-slate-300'
                  }`}
                >
                  <ChevronDown
                    className={`h-4 w-4 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </span>
              </button>

              {isOpen && (
                <div className="border-t border-[#222922] px-5 pb-5 pt-3 text-xs leading-relaxed text-slate-300 sm:text-[13px]">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
