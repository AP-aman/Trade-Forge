'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  ArrowUpRight,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { triggerFeedbackModal } from '@/components/FeedbackWidget';
import ParticleBrandWatermark from '@/components/ParticleBrandWatermark';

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
  { href: '/faq', label: 'FAQ & Risk Answers' },
];

const WORKSPACE_ABOUT_LINKS = [
  { href: '/strategies', label: 'Algo Quant Studio' },
  { href: '/portfolio', label: 'Paper Portfolio & Passbook' },
  { href: '/portfolio', label: 'Top Traders Leaderboard' },
  { href: '/admin', label: 'Admin Governance' },
  { href: '/#features', label: 'Platform Architecture' },
  { href: '/privacy', label: 'Privacy Policy' },
];

const WATER_SHIMMER_WIDTHS = [
  'w-10',
  'w-6',
  'w-14',
  'w-8',
  'w-5',
  'w-12',
  'w-7',
  'w-4',
];

function FooterHorizonBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Seamless dissolve: main page matte black -> soft pine -> whitish-mint mist -> deep green ocean */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, #08090a 0%, #0b110b 11%, #1b311b 20%, #72c46d 31%, #d6fad2 40%, #f1fff0 47%, #c4f6be 53%, #2b8921 63%, #11470e 76%, #061d06 90%, #030b04 100%)',
        }}
      />

      {/* Soft sunlit whitish glow behind the mist horizon */}
      <div
        className="absolute left-1/2 top-[34%] h-[280px] w-[1100px] -translate-x-1/2 rounded-full blur-3xl"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(255, 255, 255, 0.72) 0%, rgba(167, 250, 146, 0.35) 55%, transparent 78%)',
        }}
      />

      {/* Layered organic wave horizon transitioning into deep emerald depth */}
      <svg
        viewBox="0 0 1440 240"
        preserveAspectRatio="none"
        className="absolute inset-x-0 top-[47%] h-[220px] w-full sm:top-[48%]"
      >
        <defs>
          <linearGradient id="tfWaveDeep" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1e7518" />
            <stop offset="58%" stopColor="#0e3b0c" />
            <stop offset="100%" stopColor="#061d06" />
          </linearGradient>
        </defs>

        {/* Back pale mint mist ridge */}
        <path
          d="M0,78 C240,26 420,108 720,62 C1020,16 1230,96 1440,52 L1440,240 L0,240 Z"
          fill="rgba(182, 248, 174, 0.72)"
        />
        {/* Mid parrot-emerald swell */}
        <path
          d="M0,108 C290,54 560,136 860,92 C1120,54 1290,114 1440,86 L1440,240 L0,240 Z"
          fill="rgba(54, 181, 34, 0.82)"
        />
        {/* Deep foreground ocean basin */}
        <path
          d="M0,136 C210,104 470,158 770,126 C1050,96 1260,148 1440,122 L1440,240 L0,240 Z"
          fill="url(#tfWaveDeep)"
        />
      </svg>

      {/* Deep emerald underwater base below waves */}
      <div
        className="absolute inset-x-0 bottom-0 top-[calc(48%+190px)]"
        style={{
          background:
            'linear-gradient(180deg, #061d06 0%, #041305 55%, #030a03 100%)',
        }}
      />

      {/* Underwater sunbeam light shafts */}
      <div className="absolute inset-x-0 bottom-0 top-[52%] opacity-60">
        <div className="absolute left-[22%] top-0 h-full w-40 -skew-x-12 bg-gradient-to-b from-[#d9ffd4]/15 via-[#5ef316]/[0.05] to-transparent blur-2xl" />
        <div className="absolute left-[56%] top-0 h-full w-52 -skew-x-6 bg-gradient-to-b from-[#efffeb]/20 via-[#5ef316]/[0.07] to-transparent blur-2xl" />
        <div className="absolute right-[16%] top-0 h-full w-36 -skew-x-12 bg-gradient-to-b from-[#d9ffd4]/12 via-transparent to-transparent blur-2xl" />
      </div>

      {/* Shimmering surface light flecks */}
      <div className="absolute left-[60%] top-[61%] flex -translate-x-1/2 flex-col items-center gap-1.5 opacity-65">
        {WATER_SHIMMER_WIDTHS.map((widthClass, idx) => (
          <span
            key={widthClass}
            className={`h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#ecffea]/80 to-transparent ${widthClass}`}
            style={{
              opacity: Math.max(0.2, 0.9 - idx * 0.1),
              transform: `translateX(${(idx % 2 === 0 ? 1 : -1) * idx * 2}px)`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * Smart hybrid footer:
 * - Hidden on /login and /register so auth cards remain uncluttered.
 * - Slim 1-line status bar on authenticated trading workspaces.
 * - On public landing: top social/QR strip + split 2-box ALOMA-inspired layout
 *   (interactive 3D Developer Card on left + link directory & inline email bar on right)
 *   above the full-width cursor-reactive particle TradeForge watermark.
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
              <Link href="/privacy" className="transition hover:text-[#5ef316]">
                Privacy Policy
              </Link>
              <button
                type="button"
                onClick={triggerFeedbackModal}
                className="transition hover:text-[#5ef316]"
              >
                Feedback
              </button>
            </div>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="relative mt-20 overflow-hidden bg-[#08090a]">
      <FooterHorizonBackdrop />

      <div className="relative z-10 mx-auto max-w-[1440px] px-4 pb-10 pt-16 sm:px-6">
        {/* Top Row: Platform Summary + Quick Terminal QR Card */}
        <div className="flex flex-col items-start justify-between gap-6 border-b border-white/[0.08] pb-10 md:flex-row md:items-center">
          <div>
            <h3 className="text-base font-bold text-white">
              Practice algorithmic &amp; live chart trading
            </h3>
            <p className="mt-1.5 text-xs text-slate-400">
              Real-time Binance &amp; NSE feeds · Instant ₹1,00,000 virtual capital
            </p>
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
              className="relative flex h-full flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-b from-[#5ef316] via-[#7fff42] to-[#cbff9c] p-6 text-[#08090a] ring-1 ring-[#08090a]/20 shadow-[0_24px_60px_rgba(14,72,12,0.38)]"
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

                <div className="flex flex-wrap items-center gap-2.5">
                  <a
                    href="https://github.com/AP-aman"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="GitHub @AP-aman"
                    title="GitHub @AP-aman"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#08090a] text-[#5ef316] shadow-[0_4px_0_#1e2919] transition hover:-translate-y-0.5 hover:bg-[#16181b]"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.1.78-.25.78-.55 0-.27-.01-1-.02-1.96-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.05 11.05 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.66.79.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
                    </svg>
                  </a>
                  <a
                    href="https://www.linkedin.com/in/amanpuri123"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#08090a] px-3.5 text-xs font-bold text-white shadow-[0_4px_0_#1e2919] transition hover:-translate-y-0.5 hover:bg-[#16181b]"
                  >
                    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-[#5ef316]" aria-hidden="true">
                      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
                    </svg>
                    <span>LinkedIn</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#5ef316]" />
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
                  <li>
                    <button
                      type="button"
                      onClick={triggerFeedbackModal}
                      className="transition hover:text-[#5ef316]"
                    >
                      Send Feedback
                    </button>
                  </li>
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

        {/* Full-Width Cursor-Interactive Particle Brand Watermark */}
        <ParticleBrandWatermark />

        {/* Bottom Architectural Status & Meta Strip */}
        <div className="flex flex-col items-start justify-between gap-3 font-mono text-xs text-emerald-100/70 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5 text-emerald-50">
            <span className="h-2 w-2 rounded-full bg-[#5ef316] shadow-[0_0_8px_rgba(94,243,22,0.85)]" />
            <span>All systems operational</span>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <span>Paper Trading Mode</span>
            <span>Zero Real-Money Risk</span>
            <Link href="/privacy" className="transition hover:text-[#5ef316]">
              Privacy Policy
            </Link>
            <span>© {new Date().getFullYear()} TradeForge</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
