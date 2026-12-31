'use client';

import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';

const LAST_UPDATED = 'December 2026';

const QUICK_HIGHLIGHTS = [
  {
    badge: '01 · Zero Real Money',
    title: 'No Bank, Card, or KYC Data',
    detail:
      'TradeForge operates 100% on virtual ₹1,00,000 paper capital. We never request or store bank accounts, UPI IDs, cards, PAN, or Aadhaar numbers.',
  },
  {
    badge: '02 · Minimal Auth Data',
    title: 'Email or Google OAuth Only',
    detail:
      'Local accounts store your name, email, and bcrypt-hashed password (12 rounds). Google sign-in reads only standard openid, email, and profile fields.',
  },
  {
    badge: '03 · HttpOnly Sessions',
    title: 'No Ad Trackers or Selling',
    detail:
      'Authentication runs on HttpOnly, SameSite=Lax JWT cookies (tradeforge_token) and short-lived OAuth state cookies—zero third-party advertising trackers.',
  },
];

const POLICY_SECTIONS = [
  {
    id: 'paper-sandbox',
    number: '01',
    title: 'Paper Trading Environment & Zero Financial Data',
    summary:
      'TradeForge is a simulated market and algorithmic backtesting sandbox built strictly for learning, strategy validation, and execution practice.',
    points: [
      'Every account is initialized with virtual INR 100,000.00 paper funds and has no monetary cash value.',
      'We do not collect, process, or retain payment instruments, bank routing details, broker demat credentials, PAN, or government KYC documents.',
      'All order tickets, holdings, passbook ledger entries, and profit/loss metrics represent simulated paper activity.',
    ],
  },
  {
    id: 'data-collected',
    number: '02',
    title: 'Information We Collect & Why',
    summary:
      'We collect only the minimum account and simulation records needed to authenticate your workspace and keep your paper ledger accurate.',
    points: [
      'Account Identity: Name, email address, account role, and authProvider (local or google). Passwords for email sign-up are salted and hashed with bcrypt before storage.',
      'Google OAuth 2.0 Sign-In: When you choose Continue with Google, TradeForge requests only openid, email, and profile scopes to verify your identity and map your Google ID to your workspace.',
      'Trading & Quant Records: Virtual wallet balance, paper orders, portfolio holdings, immutable ledger entries stored with Decimal128 precision, and saved quant strategy rules/backtest runs.',
      'Operational Telemetry: Container health status, order queue metrics, and rate-limit counters stored briefly in Redis to protect stability.',
    ],
  },
  {
    id: 'cookies-auth',
    number: '03',
    title: 'Cookies & Session Security',
    summary:
      'TradeForge uses strictly necessary security cookies rather than cross-site marketing or analytics cookies.',
    points: [
      'tradeforge_token: An HttpOnly, SameSite=Lax signed JWT session cookie that keeps you logged into your terminal without exposing your token to client-side JavaScript.',
      'tradeforge_oauth_state: A temporary CSRF protection cookie verified during the Google OAuth 2.0 callback flow and cleared automatically.',
      'UI Preferences: Lightweight browser preferences (such as active workspace navigation state) stay local to your browser session.',
    ],
  },
  {
    id: 'storage-protection',
    number: '04',
    title: 'Data Storage, Integrity & Third-Party Services',
    summary:
      'Your paper account and simulated execution history are isolated to the TradeForge stack and never sold or rented.',
    points: [
      'MongoDB ACID Ledger: Paper trades, wallet locks, and settlements execute inside ACID transactions so virtual balances cannot drift.',
      'Redis Real-Time Bus: Live tick quotes and BullMQ backtest jobs flow through Redis pub/sub channels in memory with no personal payment data attached.',
      'External Sign-In & Live Feeds: Google receives standard OAuth handshake requests only when you explicitly click Continue with Google; simulated or public market symbol quotes contain no user PII.',
    ],
  },
  {
    id: 'user-controls',
    number: '05',
    title: 'Your Controls, Retention & Contact',
    summary:
      'You stay in control of your TradeForge workspace and can inspect, reset, or remove your simulated workspace records at any time.',
    points: [
      'Sign out anytime to immediately clear your session cookie from the browser.',
      'Delete custom quant strategies or reset/review your paper ledger inside your workspace tools.',
      'Questions or deletion requests about your TradeForge demo account can be raised through the official GitHub repository (@AP-aman/Trade-Forge) or linked developer LinkedIn listed in the footer.',
    ],
  },
];

export default function PrivacyPolicyPage() {
  const { user } = useAuth();

  return (
    <div className="mx-auto max-w-6xl space-y-10 py-6">
      {/* Header Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-[#26282b] bg-[#121315] p-6 sm:p-10">
        <div className="aurora-rays opacity-75" />
        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <Link
              href="/"
              className="mb-4 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-[#5ef316] hover:underline"
            >
              &larr; Back to Home
            </Link>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#5ef316]/30 bg-[#5ef316]/10 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-[#5ef316]">
              <span>Legal &amp; Trust</span>
              <span className="text-[#5ef316]/50">•</span>
              <span>Updated {LAST_UPDATED}</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              TradeForge <span className="text-[#5ef316]">Privacy Policy</span>
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-[#a1a3a8] sm:text-base">
              Built for transparent paper trading and quant backtesting. Here is
              the exact data TradeForge collects, how session cookies and Google
              OAuth 2.0 work, and why we never touch real-money banking details.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href={user ? '/terminal' : '/register'}
              className="tf-btn-emerald inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
            >
              {user ? 'Open Live Terminal' : 'Launch Free ₹1L Account'}
            </Link>
            <Link
              href="/faq"
              className="inline-flex items-center gap-2 rounded-full border border-[#26282b] bg-[#08090a]/80 px-5 py-2.5 text-sm font-semibold text-white transition hover:border-[#5ef316]/50"
            >
              View FAQ
            </Link>
          </div>
        </div>
      </section>

      {/* At-a-Glance Highlights */}
      <section aria-label="Privacy highlights" className="grid gap-5 md:grid-cols-3">
        {QUICK_HIGHLIGHTS.map((item) => (
          <div key={item.badge} className="tf-card">
            <div className="tf-card-inner p-6">
              <span className="inline-block rounded-full border border-[#5ef316]/25 bg-[#5ef316]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#5ef316]">
                {item.badge}
              </span>
              <h2 className="mt-3 text-lg font-bold text-white">{item.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#a1a3a8]">
                {item.detail}
              </p>
            </div>
          </div>
        ))}
      </section>

      {/* Quick Jump Navigation */}
      <nav
        aria-label="Privacy sections"
        className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-[#26282b] bg-[#121315]/80 p-4"
      >
        <span className="mr-1 font-mono text-[11px] uppercase tracking-[0.18em] text-[#8f9299]">
          Jump to:
        </span>
        {POLICY_SECTIONS.map((sec) => (
          <a
            key={sec.id}
            href={`#${sec.id}`}
            className="rounded-full border border-[#26282b] bg-[#08090a] px-3 py-1.5 font-mono text-xs text-[#c7c9ce] transition hover:border-[#5ef316]/50 hover:text-[#5ef316]"
          >
            {sec.number}. {sec.title.split('&')[0].trim()}
          </a>
        ))}
      </nav>

      {/* Policy Sections */}
      <section className="space-y-5">
        {POLICY_SECTIONS.map((section) => (
          <article
            key={section.id}
            id={section.id}
            className="scroll-mt-24 rounded-2xl border border-[#26282b] bg-[#121315] p-6 sm:p-8"
          >
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#5ef316]/30 bg-[#5ef316]/10 font-mono text-xs font-bold text-[#5ef316]">
                {section.number}
              </span>
              <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                {section.title}
              </h2>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-[#c4c6cb] sm:text-base">
              {section.summary}
            </p>

            <ul className="mt-5 space-y-3 border-t border-[#26282b]/80 pt-5">
              {section.points.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-3 text-sm leading-relaxed text-[#9b9ea5]"
                >
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#5ef316]" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </section>

      {/* Bottom Trust Banner */}
      <section className="rounded-3xl border border-[#5ef316]/25 bg-gradient-to-br from-[#0f1a0c] via-[#121315] to-[#0b0d0e] p-6 sm:p-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#5ef316]">
              Paper-Only Guarantee
            </p>
            <h3 className="mt-1 text-xl font-bold text-white">
              Need more details on simulated execution or risk rules?
            </h3>
            <p className="mt-1 text-sm text-[#a1a3a8]">
              Explore our beginner guides in Skill Hub or review answers in the FAQ.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/skill-hub"
              className="rounded-full border border-[#26282b] bg-[#08090a] px-4 py-2 text-sm font-semibold text-white transition hover:border-[#5ef316]/50 hover:text-[#5ef316]"
            >
              Skill Hub
            </Link>
            <Link
              href="/faq"
              className="tf-btn-emerald rounded-full px-5 py-2 text-sm font-semibold"
            >
              Explore FAQ
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
