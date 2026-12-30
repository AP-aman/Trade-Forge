'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Activity, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const PLATFORM_LINKS = [
  { href: '/#markets', label: 'Live Markets' },
  { href: '/#features', label: 'Trading Features' },
  { href: '/#algo-quant', label: 'Algo Quant Engine' },
  { href: '/', label: 'Trading Terminal' },
];

const STRATEGY_LINKS = [
  { href: '/strategies', label: 'SMA & EMA Crossover' },
  { href: '/strategies', label: 'RSI Momentum' },
  { href: '/strategies', label: 'Bollinger Bands' },
  { href: '/login', label: 'Market, Limit & SL/TP' },
];

const ACCOUNT_LINKS = [
  { href: '/register', label: 'Create Free Account' },
  { href: '/login', label: 'Sign In to Terminal' },
  { href: '/portfolio', label: 'Portfolio & Passbook' },
  { href: '/portfolio', label: 'Top Traders Leaderboard' },
];

/**
 * Smart hybrid footer:
 * - Hides on /login and /register to keep auth cards focused.
 * - Renders a pro SaaS multi-column Obsidian + Emerald Aurora footer on public landing.
 * - Renders a zero-clutter single-line status bar inside authenticated trading workspaces.
 */
export default function Footer() {
  const pathname = usePathname();
  const { isAuthenticated, loading } = useAuth();

  if (loading || pathname === '/login' || pathname === '/register') {
    return null;
  }

  if (isAuthenticated) {
    return (
      <footer className="border-t border-[#1d2532] bg-[#080b10]/90">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-[11px] text-slate-400 sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-300">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
              </span>
              Live Market Stream
            </span>
            <span className="text-slate-600">·</span>
            <span>Paper Trading Mode (Virtual Capital Only)</span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <span className="hidden text-slate-500 md:inline">
              No real-money execution · Educational &amp; strategy testing use
            </span>
            <div className="flex items-center gap-3">
              <Link href="/" className="transition hover:text-emerald-400">
                Terminal
              </Link>
              <Link href="/portfolio" className="transition hover:text-emerald-400">
                Portfolio
              </Link>
              <Link href="/strategies" className="transition hover:text-emerald-400">
                Algo Studio
              </Link>
            </div>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="mt-8 border-t border-[#1d2532] bg-[#080b10]/95">
      {/* Subtle Pre-Footer Aurora CTA */}
      <div className="mx-auto max-w-5xl px-4 pt-8 sm:px-6">
        <div className="relative overflow-hidden rounded-2xl border border-[#222c3c] bg-[#0e1218] px-6 py-7 shadow-xl sm:px-8">
          <div
            aria-hidden="true"
            className="aurora-rays pointer-events-none absolute inset-x-0 top-0 h-32 opacity-75"
          />
          <div className="relative flex flex-col items-start justify-between gap-5 md:flex-row md:items-center">
            <div>
              <h2 className="text-lg font-bold text-white sm:text-xl">
                Ready to test your strategy without risking real money?
              </h2>
              <p className="mt-1 text-xs text-slate-400 sm:text-sm">
                Start with ₹1,00,000 virtual capital, live candlestick charts, and
                1-click automated execution.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/register"
                className="tf-btn-emerald inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs sm:text-sm"
              >
                Create Free Paper Account
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="rounded-full border border-[#263042] bg-[#161b23] px-5 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-emerald-500/40 hover:text-white sm:text-sm"
              >
                Login
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Multi-Column Obsidian Footer */}
      <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="space-y-3 lg:col-span-5">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 text-slate-950 shadow-md shadow-emerald-500/25">
                <Activity className="h-4 w-4 stroke-[2.5]" />
              </div>
              <div className="flex items-center">
                <span className="text-base font-bold tracking-tight text-white">
                  Trade<span className="text-emerald-400">Forge</span>
                </span>
                <span className="ml-2 rounded-md border border-[#242e3e] bg-[#141922] px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
                  PAPER QUANT
                </span>
              </div>
            </Link>

            <p className="max-w-sm text-xs leading-relaxed text-slate-400">
              Algorithmic paper trading, live crypto &amp; equity market feeds,
              and historical backtesting built for disciplined traders.
            </p>

            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Zero Real-Money Risk · Virtual Funds Only
            </div>
          </div>

          {/* Link Columns */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Platform
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-slate-400">
              {PLATFORM_LINKS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="transition hover:text-emerald-400"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Quant &amp; Orders
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-slate-400">
              {STRATEGY_LINKS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="transition hover:text-emerald-400"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Account
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-slate-400">
              {ACCOUNT_LINKS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="transition hover:text-emerald-400"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Disclaimer Strip */}
        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-[#18202c] pt-6 text-[11px] text-slate-500 sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} TradeForge. Simulated paper trading
            platform for learning and strategy verification.
          </p>
          <p>Interactive charts powered by TradingView Lightweight Charts</p>
        </div>
      </div>
    </footer>
  );
}
