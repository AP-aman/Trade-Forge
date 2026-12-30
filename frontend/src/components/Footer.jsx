'use client';

import { useId, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  ArrowUpRight,
  Bot,
  CandlestickChart,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const TRADING_ENGINE_LINKS = [
  { href: '/', label: 'Live Trading Terminal' },
  { href: '/#markets', label: 'Crypto & Equities Feed' },
  { href: '/order-types', label: 'Market & Limit Orders' },
  { href: '/order-types#stop-loss', label: 'Stop-Loss & Take-Profit' },
  { href: '/skill-hub#indicators', label: 'SMA / EMA / RSI / Bollinger' },
];

const ACCOUNT_LEARN_LINKS = [
  { href: '/register', label: 'Free Demo Account' },
  { href: '/login', label: 'Sign In to Terminal' },
  { href: '/skill-hub', label: 'Beginner Skill Hub' },
  { href: '/skill-hub#backtest-metrics', label: 'Backtesting Guide' },
  { href: '/skill-hub#wallet-faq', label: 'Wallet & Risk FAQ' },
];

const WORKSPACE_ABOUT_LINKS = [
  { href: '/strategies', label: 'Algo Quant Studio' },
  { href: '/portfolio', label: 'Paper Portfolio & Passbook' },
  { href: '/portfolio', label: 'Top Traders Leaderboard' },
  { href: '/admin', label: 'Admin Governance' },
  { href: '/#features', label: 'Platform Architecture' },
];

/**
 * Smart hybrid footer:
 * - Hidden on /login and /register so auth cards remain uncluttered.
 * - Slim 1-line status bar on authenticated trading workspaces.
 * - On public landing: top social/QR strip + split 2-box ALOMA-inspired layout
 *   (interactive 3D Developer Card on left + link directory & inline email bar on right)
 *   above the full-width outlined TradeForge watermark.
 */
export default function Footer() {
  const pathname = usePathname();
  const { isAuthenticated, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [tilt, setTilt] = useState({
    rx: 0,
    ry: 0,
    gx: 50,
    gy: 50,
    active: false,
  });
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

  const handleCardMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - y) * 9,
      ry: (x - 0.5) * 11,
      gx: x * 100,
      gy: y * 100,
      active: true,
    });
  };

  const resetCardTilt = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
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
              No real-money execution · Built by Aman Puri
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
        {/* Top Row: Social Icons + Quick Terminal QR Card */}
        <div className="flex flex-col items-start justify-between gap-6 border-b border-[#191b1e] pb-10 md:flex-row md:items-center">
          <div>
            <h3 className="text-base font-bold text-white">
              Follow us &amp; explore source code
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

        {/* ALOMA-Style Split 2-Box Architectural Footer: 3D Developer Card (Left) + Links Card (Right) */}
        <div className="mt-10 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          {/* LEFT BOX: Interactive 3D Parrot-Green Developer Card */}
          <div
            className="lg:col-span-4"
            style={{ perspective: '950px' }}
          >
            <div
              onMouseMove={handleCardMouseMove}
              onMouseLeave={resetCardTilt}
              style={{
                transformStyle: 'preserve-3d',
                transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(${tilt.active ? -4 : 0}px)`,
                transition: tilt.active
                  ? 'transform 0.12s ease-out'
                  : 'transform 0.4s ease-out',
              }}
              className="relative flex h-full flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-b from-[#5ef316] via-[#7fff42] to-[#cbff9c] p-6 text-[#08090a] shadow-[0_24px_60px_rgba(94,243,22,0.22)]"
            >
              {/* Dynamic Specular 3D Light Glare */}
              <div
                aria-hidden="true"
                style={{
                  opacity: tilt.active ? 1 : 0,
                  background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.45), transparent 55%)`,
                }}
                className="pointer-events-none absolute inset-0 transition-opacity duration-200"
              />

              {/* Top Brand + Creator Badge */}
              <div
                className="relative flex items-center justify-between gap-2"
                style={{ transform: 'translateZ(20px)' }}
              >
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#08090a] text-[#5ef316]">
                    <Activity className="h-4 w-4 stroke-[2.5]" />
                  </div>
                  <span className="text-base font-extrabold tracking-tight text-[#08090a]">
                    TradeForge
                  </span>
                </div>
                <span className="rounded-full bg-[#08090a] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#5ef316]">
                  Creator
                </span>
              </div>

              {/* Center 3D Extruded Portrait Frame */}
              <div
                className="relative my-6 flex items-center gap-4 rounded-2xl border-2 border-[#08090a] bg-[#0c0d0f] p-3 text-white shadow-[0_16px_32px_rgba(0,0,0,0.45)]"
                style={{ transform: 'translateZ(34px)' }}
              >
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 border-[#5ef316]/75 shadow-[0_0_20px_rgba(94,243,22,0.28)]">
                  <Image
                    src="/images/developer.jpg"
                    alt="Aman Puri — Lead Developer of TradeForge"
                    width={96}
                    height={96}
                    unoptimized
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-base font-extrabold tracking-tight text-white">
                    Aman Puri
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] font-semibold text-[#5ef316]">
                    Full-Stack &amp; Quant Dev
                  </div>
                  <p className="mt-1.5 text-[11px] leading-snug text-slate-300">
                    Next.js · Node.js · MongoDB · Redis · BullMQ
                  </p>
                </div>
              </div>

              {/* Bottom Tagline + 3D Tactile Developer Links */}
              <div
                className="relative space-y-3"
                style={{ transform: 'translateZ(24px)' }}
              >
                <p className="text-xs font-semibold leading-relaxed text-[#08090a]/85">
                  Engineered real-time market ticks, ACID paper wallet ledger &amp;
                  automated backtesting from scratch.
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href="https://github.com/AP-aman"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#08090a] px-3.5 py-2 text-xs font-bold text-white shadow-[0_4px_0_#1e2919] transition hover:-translate-y-0.5 hover:bg-[#16181b]"
                  >
                    <span>GitHub @AP-aman</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#5ef316]" />
                  </a>
                  <a
                    href="https://github.com/AP-aman/Trade-Forge"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-xl border border-[#08090a]/30 bg-black/10 px-3 py-2 text-xs font-bold text-[#08090a] transition hover:bg-[#08090a] hover:text-white"
                  >
                    <span>Source Repo</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT BOX: Matte Carbon Link Directory + Floating Top-Right 3D Emblem + Email Bar */}
          <div className="relative flex flex-col justify-between rounded-3xl border border-[#26282b] bg-[#121315] p-6 shadow-2xl sm:p-8 lg:col-span-8">
            {/* Floating Rotated 3D Parrot-Green TradeForge Cube */}
            <div
              aria-hidden="true"
              className="hidden h-14 w-14 rotate-12 items-center justify-center rounded-2xl border border-[#b5ff80]/60 bg-gradient-to-br from-[#5ef316] to-[#9eff6b] text-[#08090a] shadow-[0_16px_36px_rgba(94,243,22,0.35)] sm:absolute sm:-top-5 sm:right-6 sm:flex"
            >
              <Activity className="h-7 w-7 stroke-[2.5]" />
            </div>

            {/* 3 Organized Link Columns (Zero Wrapping Clutter) */}
            <div className="grid grid-cols-1 gap-8 pr-0 sm:grid-cols-3 sm:pr-14">
              <div>
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Trading &amp; Engine
                </h3>
                <ul className="mt-3.5 space-y-2.5 text-sm font-semibold text-white">
                  {TRADING_ENGINE_LINKS.map((item) => (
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

              <div>
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Account &amp; Learn
                </h3>
                <ul className="mt-3.5 space-y-2.5 text-sm font-semibold text-white">
                  {ACCOUNT_LEARN_LINKS.map((item) => (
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

              <div>
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Workspace &amp; About
                </h3>
                <ul className="mt-3.5 space-y-2.5 text-sm font-semibold text-white">
                  {WORKSPACE_ABOUT_LINKS.map((item) => (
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
            </div>

            {/* Bottom Inside Card: Copyright + Combined Email Subscribe Pill */}
            <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t border-[#222427] pt-6 sm:flex-row sm:items-center">
              <div className="space-y-0.5 font-mono text-xs text-slate-400">
                <div>© {new Date().getFullYear()} TradeForge · Built by Aman Puri</div>
                {subscribed && (
                  <div className="text-[11px] text-[#5ef316]">
                    Subscribed! Strategy alerts coming soon.
                  </div>
                )}
              </div>

              <form
                onSubmit={handleSubscribe}
                className="flex w-full items-center gap-1.5 rounded-xl border border-[#2a2c30] bg-[#08090a] p-1.5 transition focus-within:border-[#5ef316]/70 sm:w-auto"
              >
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (subscribed) setSubscribed(false);
                  }}
                  placeholder="Enter email address"
                  aria-label="Email address for strategy updates"
                  className="w-full bg-transparent px-3 py-1.5 font-mono text-xs text-white placeholder-slate-500 outline-none sm:w-48"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-lg bg-[#5ef316] px-4 py-1.5 font-mono text-xs font-bold text-[#08090a] transition hover:bg-[#8bff4d]"
                >
                  Subscribe
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Full-Width Giant Outlined Brand Watermark */}
        <div className="my-12 overflow-hidden sm:my-14" aria-hidden="true">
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
