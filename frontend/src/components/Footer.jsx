'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bot, CandlestickChart, ChevronRight } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const TRADING_MODE_LINKS = [
  { href: '/', label: 'Live Trading Terminal' },
  { href: '/#markets', label: 'Crypto Pairs (BTC, ETH, SOL)' },
  { href: '/#markets', label: 'Equities (RELIANCE, TCS, INFY)' },
  { href: '/order-types#market', label: 'Market Execution' },
  { href: '/order-types#limit', label: 'Limit Orders' },
];

const QUANT_ENGINE_LINKS = [
  { href: '/skill-hub#indicators', label: 'SMA & EMA Crossover' },
  { href: '/skill-hub#indicators', label: 'RSI Momentum Bot' },
  { href: '/skill-hub#indicators', label: 'Bollinger Bands' },
  { href: '/order-types#stop-loss', label: 'Stop-Loss & Take-Profit' },
];

const ACCOUNT_LINKS = [
  { href: '/register', label: 'Free Demo Account' },
  { href: '/login', label: 'Sign In to Terminal' },
  { href: '/portfolio', label: 'Paper Portfolio' },
  { href: '/portfolio', label: 'Trade Passbook' },
];

const LEARN_SUPPORT_LINKS = [
  { href: '/skill-hub', label: 'Skill Hub' },
  { href: '/order-types', label: 'Order Types Manual' },
  { href: '/skill-hub#backtest-metrics', label: 'Backtesting Guide' },
  { href: '/skill-hub#wallet-faq', label: 'Wallet FAQ' },
];

const PLATFORM_LINKS = [
  { href: '/strategies', label: 'Algo Quant Studio' },
  { href: '/portfolio', label: 'Top Traders Leaderboard' },
  { href: '/admin', label: 'Admin Governance' },
];

const ABOUT_LINKS = [
  { href: '/#features', label: 'Platform Features' },
  { href: '/#algo-quant', label: 'Quantitative Engine' },
  { href: '/skill-hub#wallet-faq', label: 'Zero Real-Money Risk' },
];

/**
 * Smart hybrid footer:
 * - Hidden on /login and /register so auth cards remain uncluttered.
 * - Renders a slim 1-line workspace status strip for authenticated traders.
 * - Renders the social + quick-access bar, multi-section directory (Image 5),
 *   newsletter subscribe box, and full-width TradeForge architectural watermark on landing.
 */
export default function Footer() {
  const pathname = usePathname();
  const { isAuthenticated, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const gradId = useId().replace(/:/g, '');

  if (loading || pathname === '/login' || pathname === '/register') {
    return null;
  }

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) return;
    setSubscribed(true);
    setEmail('');
  };

  if (isAuthenticated) {
    return (
      <footer className="mt-8 border-t border-[#1e2024] bg-[#040506]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 font-mono text-[11px] text-slate-400 sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(94,243,22,0.75)]" />
              All systems operational
            </span>
            <span className="text-slate-700">·</span>
            <span>Paper Trading Mode (Virtual Capital Only)</span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <span className="hidden text-slate-500 md:inline">
              No real-money execution · Educational &amp; backtesting use
            </span>
            <div className="flex items-center gap-4">
              <Link href="/" className="transition hover:text-[#5ef316]">
                Terminal
              </Link>
              <Link href="/portfolio" className="transition hover:text-[#5ef316]">
                Portfolio
              </Link>
              <Link href="/strategies" className="transition hover:text-[#5ef316]">
                Algo Studio
              </Link>
              <Link href="/skill-hub" className="transition hover:text-[#5ef316]">
                Skill Hub
              </Link>
            </div>
          </div>
        </div>
      </footer>
    );
  }

  const strokeGradId = `${gradId}-wm-stroke`;
  const fillGradId = `${gradId}-wm-fill`;

  return (
    <footer className="mt-20 border-t border-[#1e2024] bg-[#040506]">
      <div className="mx-auto max-w-[1440px] px-4 pb-10 pt-14 sm:px-6">
        {/* Top Row (Image 5): Social Links + Quick Terminal QR Card */}
        <div className="flex flex-col items-start justify-between gap-6 border-b border-[#191b1e] pb-10 md:flex-row md:items-center">
          <div>
            <h3 className="text-base font-bold text-white">
              Follow us &amp; explore code
            </h3>
            <div className="mt-3 flex items-center gap-2.5">
              <a
                href="https://github.com/AP-aman/Trade-Forge"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="TradeForge GitHub"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#2a2c30] bg-[#0b0c0d] text-slate-300 transition hover:border-[#5ef316] hover:text-[#5ef316]"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                  <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.1.78-.25.78-.55 0-.27-.01-1-.02-1.96-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.05 11.05 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.66.79.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
                </svg>
              </a>
              <Link
                href="/"
                aria-label="Live Terminal"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#2a2c30] bg-[#0b0c0d] text-slate-300 transition hover:border-[#5ef316] hover:text-[#5ef316]"
              >
                <CandlestickChart className="h-4 w-4" />
              </Link>
              <Link
                href="/strategies"
                aria-label="Algo Studio"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#2a2c30] bg-[#0b0c0d] text-slate-300 transition hover:border-[#5ef316] hover:text-[#5ef316]"
              >
                <Bot className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <Link
            href="/register"
            className="flex items-center gap-4 rounded-2xl border border-[#26282b] bg-[#0b0c0d] p-3.5 transition hover:border-[#5ef316]/50"
          >
            {/* Geometric QR-Pattern Crest */}
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-white p-1.5">
              <svg viewBox="0 0 36 36" className="h-full w-full" aria-hidden="true">
                <rect x="2" y="2" width="11" height="11" rx="2" stroke="#08090a" strokeWidth="2.5" fill="none" />
                <rect x="5.5" y="5.5" width="4" height="4" fill="#08090a" />
                <rect x="23" y="2" width="11" height="11" rx="2" stroke="#08090a" strokeWidth="2.5" fill="none" />
                <rect x="26.5" y="5.5" width="4" height="4" fill="#08090a" />
                <rect x="2" y="23" width="11" height="11" rx="2" stroke="#08090a" strokeWidth="2.5" fill="none" />
                <rect x="5.5" y="26.5" width="4" height="4" fill="#08090a" />
                <rect x="16" y="4" width="4" height="4" fill="#08090a" />
                <rect x="16" y="12" width="4" height="6" fill="#08090a" />
                <rect x="23" y="17" width="5" height="5" fill="#08090a" />
                <rect x="29" y="25" width="5" height="9" fill="#08090a" />
                <rect x="17" y="24" width="6" height="4" fill="#36b505" />
              </svg>
            </div>
            <div>
              <div className="text-sm font-bold leading-snug text-white">
                Your market sandbox
                <br />
                is in your hands
              </div>
              <div className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#5ef316]">
                Launch demo account
                <ChevronRight className="h-3.5 w-3.5" />
              </div>
            </div>
          </Link>
        </div>

        {/* Middle Directory Columns (Image 5 Style + Market Alert Subscribe Box) */}
        <div className="mt-12 grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Col 1: Trading */}
          <div className="border-t border-[#242629] pt-5 lg:col-span-3">
            <h3 className="text-base font-medium tracking-tight text-slate-300">
              Trading
            </h3>
            <div className="mt-4 text-[11px] font-medium text-slate-500">
              Trading modes
            </div>
            <ul className="mt-2 space-y-2 font-mono text-xs text-slate-300">
              {TRADING_MODE_LINKS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="transition hover:text-[#5ef316]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>

            <div className="mt-5 text-[11px] font-medium text-slate-500">
              Quant &amp; safety engine
            </div>
            <ul className="mt-2 space-y-2 font-mono text-xs text-slate-300">
              {QUANT_ENGINE_LINKS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="transition hover:text-[#5ef316]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 2: Account + Learn & Support */}
          <div className="border-t border-[#242629] pt-5 lg:col-span-3">
            <h3 className="text-base font-medium tracking-tight text-slate-300">
              Account
            </h3>
            <ul className="mt-4 space-y-2 font-mono text-xs text-slate-300">
              {ACCOUNT_LINKS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="transition hover:text-[#5ef316]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>

            <h3 className="mt-6 text-base font-medium tracking-tight text-slate-300">
              Learn &amp; Support
            </h3>
            <ul className="mt-3 space-y-2 font-mono text-xs text-slate-300">
              {LEARN_SUPPORT_LINKS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="transition hover:text-[#5ef316]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3: Workspace & About */}
          <div className="border-t border-[#242629] pt-5 lg:col-span-2">
            <h3 className="text-base font-medium tracking-tight text-slate-300">
              Workspace
            </h3>
            <ul className="mt-4 space-y-2 font-mono text-xs text-slate-300">
              {PLATFORM_LINKS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="transition hover:text-[#5ef316]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>

            <h3 className="mt-6 text-base font-medium tracking-tight text-slate-300">
              About
            </h3>
            <ul className="mt-3 space-y-2 font-mono text-xs text-slate-300">
              {ABOUT_LINKS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="transition hover:text-[#5ef316]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 4: Strategy & Market Alerts Subscribe Box */}
          <div className="border-t border-[#242629] pt-5 lg:col-span-4">
            <h3 className="text-base font-medium leading-snug tracking-tight text-slate-200">
              Sign up for market alerts &amp; strategy updates
            </h3>

            <form onSubmit={handleSubscribe} className="mt-4 space-y-3">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (subscribed) setSubscribed(false);
                }}
                placeholder="Your email"
                aria-label="Email address for market updates"
                className="w-full rounded-lg border border-[#26282b] bg-[#08090a] px-4 py-3 font-mono text-xs text-slate-100 placeholder-slate-500 outline-none transition focus:border-[#5ef316]/70"
              />

              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-[11px] text-[#5ef316]">
                  {subscribed ? 'Subscribed! Alerts coming soon.' : ''}
                </span>
                <button
                  type="submit"
                  className="rounded-lg bg-[#5ef316] px-5 py-2.5 font-mono text-xs font-bold text-[#08090a] transition hover:bg-[#8bff4d]"
                >
                  Subscribe
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Full-Width Giant Outlined Brand Watermark */}
        <div className="my-12 overflow-hidden sm:my-16" aria-hidden="true">
          <svg
            viewBox="0 0 1160 190"
            className="h-auto w-full select-none"
            fill="none"
          >
            <defs>
              <linearGradient
                id={strokeGradId}
                x1="0%"
                y1="0%"
                x2="100%"
                y2="0%"
              >
                <stop offset="0%" stopColor="#2b5a14" />
                <stop offset="45%" stopColor="#263322" />
                <stop offset="100%" stopColor="#222427" />
              </linearGradient>
              <linearGradient
                id={fillGradId}
                x1="0%"
                y1="0%"
                x2="0%"
                y2="100%"
              >
                <stop offset="0%" stopColor="rgba(94, 243, 22, 0.05)" />
                <stop offset="100%" stopColor="rgba(4, 5, 6, 0)" />
              </linearGradient>
            </defs>

            {/* Outlined TradeForge Pulse Crest */}
            <rect
              x="8"
              y="26"
              width="126"
              height="126"
              rx="34"
              fill={`url(#${fillGradId})`}
              stroke={`url(#${strokeGradId})`}
              strokeWidth="1.5"
            />
            <path
              d="M32 94 H54 L68 58 L82 122 L96 78 L112 94"
              stroke={`url(#${strokeGradId})`}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Giant Outlined Wordmark */}
            <text
              x="166"
              y="142"
              fontSize="154"
              fontWeight="600"
              letterSpacing="-4"
              fontFamily="ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif"
              fill={`url(#${fillGradId})`}
              stroke={`url(#${strokeGradId})`}
              strokeWidth="1.4"
            >
              TradeForge
            </text>
          </svg>
        </div>

        {/* Bottom Architectural Status & Meta Strip */}
        <div className="flex flex-col items-start justify-between gap-3 font-mono text-xs text-slate-500 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5 text-slate-400">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(94,243,22,0.75)]" />
            <span>All systems operational</span>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <span>Paper Trading Mode</span>
            <span>Zero Real-Money Risk</span>
            <span>© {new Date().getFullYear()} TradeForge</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
