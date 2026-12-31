'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  ArrowRight,
  BarChart3,
  BookOpen,
  Bot,
  Briefcase,
  CandlestickChart,
  ChevronDown,
  Cpu,
  Gift,
  HelpCircle,
  Layers,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { formatMoney } from '@/lib/format';
import { FAQ_ITEMS } from '@/components/FaqAccordion';

const QUICK_SEARCH_ITEMS = [
  {
    title: 'BTCUSDT — Bitcoin / USDT',
    category: 'Market',
    href: '/#markets',
    authHref: '/',
  },
  {
    title: 'ETHUSDT — Ethereum / USDT',
    category: 'Market',
    href: '/#markets',
    authHref: '/',
  },
  {
    title: 'SOLUSDT — Solana / USDT',
    category: 'Market',
    href: '/#markets',
    authHref: '/',
  },
  {
    title: 'RELIANCE — Reliance Industries',
    category: 'Market',
    href: '/#markets',
    authHref: '/',
  },
  {
    title: 'TCS — Tata Consultancy Services',
    category: 'Market',
    href: '/#markets',
    authHref: '/',
  },
  {
    title: 'INFY — Infosys Ltd',
    category: 'Market',
    href: '/#markets',
    authHref: '/',
  },
  {
    title: 'Trading Terminal & Live Charts',
    category: 'Workspace',
    href: '/login',
    authHref: '/',
  },
  {
    title: 'Paper Portfolio & Transaction Passbook',
    category: 'Workspace',
    href: '/login',
    authHref: '/portfolio',
  },
  {
    title: 'Skill Hub — Beginner Guide & Tutorial',
    category: 'Learn',
    href: '/skill-hub',
    authHref: '/skill-hub',
  },
  {
    title: 'Order Types — Market, Limit, SL & TP',
    category: 'Learn',
    href: '/order-types',
    authHref: '/order-types',
  },
  {
    title: 'Algo Studio — SMA / EMA / RSI / Bollinger',
    category: 'Quant',
    href: '/skill-hub#indicators',
    authHref: '/strategies',
  },
  {
    title: 'Historical Strategy Backtesting',
    category: 'Quant',
    href: '/skill-hub#backtest-metrics',
    authHref: '/strategies',
  },
  {
    title: 'FAQ — Frequently Asked Questions',
    category: 'Learn',
    href: '/#faq',
    authHref: '/faq',
  },
  {
    title: 'Admin Governance Panel',
    category: 'Admin',
    href: '/admin',
    authHref: '/admin',
  },
];

const LEARN_GUIDES = [
  {
    id: 'skill-hub',
    href: '/skill-hub',
    label: 'Skill Hub',
    title: 'Skill Hub: Step-by-Step Beginner Guide',
    summary:
      'Learn how to start with ₹1,00,000 paper money, pick live charts, understand SMA/EMA/RSI/Bollinger indicators, and automate safe bots.',
  },
  {
    id: 'orders',
    href: '/order-types',
    label: 'Order Types Guide',
    title: 'Order Types: Market, Limit, Stop-Loss & Take-Profit',
    summary:
      'Market executes instantly at live price; Limit waits cleanly for your target price; Stop-Loss & Take-Profit auto-manage risk and profits.',
  },
  {
    id: 'backtest',
    href: '/skill-hub#backtest-metrics',
    label: 'Backtesting & Metrics',
    title: 'Reading ROI, Win Rate & Drawdown Reports',
    summary:
      'Check how your strategy performed across 100 past candles before turning your live Auto Bot ON.',
  },
  {
    id: 'wallet',
    href: '/faq',
    label: 'Paper Wallet FAQ',
    title: 'Paper Wallet & Virtual Capital Rules',
    summary:
      'Understand Available Cash vs Locked Cash on open orders, zero real-money risk, and fair ₹1,00,000 wallet resets.',
  },
];

const PILL_ITEMS = [
  { id: 'trading', label: 'Trading' },
  { id: 'studio', label: 'Quant Studio' },
  { id: 'learn', label: 'Learn & Support' },
  { id: 'about', label: 'About' },
  { id: 'faq', label: 'FAQ' },
  { id: 'bonus', label: 'Free ₹1L', dot: true },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, wallet, isAuthenticated, isAdmin, loading, logout } = useAuth();

  const [activeMenu, setActiveMenu] = useState(null);
  const [selectedGuideId, setSelectedGuideId] = useState('skill-hub');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  const headerRef = useRef(null);
  const searchInputRef = useRef(null);
  const closeTimerRef = useRef(null);

  const cancelCloseTimer = () => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const openMenu = (id) => {
    cancelCloseTimer();
    setActiveMenu(id);
  };

  const scheduleClose = () => {
    cancelCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setActiveMenu(null);
    }, 140);
  };

  useEffect(() => {
    cancelCloseTimer();
    setActiveMenu(null);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    return () => cancelCloseTimer();
  }, []);

  useEffect(() => {
    if (activeMenu === 'search') {
      const timer = window.setTimeout(() => {
        searchInputRef.current?.focus();
      }, 40);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [activeMenu]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setActiveMenu(null);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setActiveMenu(null);
        setMobileOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const handleLogout = async () => {
    setActiveMenu(null);
    await logout();
    router.push('/');
  };

  const toggleMenu = (id) => {
    setActiveMenu((prev) => (prev === id ? null : id));
  };

  const closeAndNavigate = (href) => {
    setActiveMenu(null);
    setMobileOpen(false);
    router.push(href);
  };

  const selectedGuide =
    LEARN_GUIDES.find((g) => g.id === selectedGuideId) || LEARN_GUIDES[0];

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredResults = QUICK_SEARCH_ITEMS.filter((item) => {
    if (item.category === 'Admin' && !isAdmin) return false;
    if (!normalizedQuery) return true;
    return (
      item.title.toLowerCase().includes(normalizedQuery) ||
      item.category.toLowerCase().includes(normalizedQuery)
    );
  }).slice(0, 6);

  const workspaceMobileLinks = [
    { href: '/', label: 'Terminal', icon: CandlestickChart },
    { href: '/portfolio', label: 'Portfolio', icon: Briefcase },
    { href: '/strategies', label: 'Algo Studio', icon: Bot },
  ];
  if (isAdmin) {
    workspaceMobileLinks.push({
      href: '/admin',
      label: 'Admin',
      icon: ShieldCheck,
    });
  }

  return (
    <header
      ref={headerRef}
      onMouseEnter={cancelCloseTimer}
      onMouseLeave={() => {
        if (activeMenu && activeMenu !== 'search') {
          scheduleClose();
        }
      }}
      className="sticky top-0 z-50 border-b border-[#1c1e21] bg-[#0a0b0c]/95 backdrop-blur-md"
    >
      {/* Subtle Parrot Green top hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none h-[1px] w-full bg-gradient-to-r from-transparent via-[#5ef316]/65 to-transparent"
      />

      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand Lockup */}
        <Link
          href="/"
          onClick={() => setActiveMenu(null)}
          className="flex shrink-0 items-center gap-2.5"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#5ef316] to-[#36b505] text-[#08090a] shadow-md shadow-[#5ef316]/25">
            <Activity className="h-4 w-4 stroke-[2.6]" />
          </div>
          <div className="flex items-center">
            <span className="text-base font-bold tracking-tight text-white">
              Trade<span className="text-[#5ef316]">Forge</span>
            </span>
            <span className="ml-2 hidden rounded-md border border-[#2a2c30] bg-[#141517] px-1.5 py-0.5 text-[10px] font-medium text-slate-400 xl:inline-block">
              PAPER QUANT
            </span>
          </div>
        </Link>

        {/* Olymptrade-Inspired Centered Floating Pill Navigation */}
        <nav
          aria-label="Primary menu"
          className="hidden items-center gap-1 rounded-full border border-[#2a2c30] bg-[#161719]/95 px-2.5 py-1.5 shadow-xl lg:flex"
        >
          {PILL_ITEMS.map((item) => {
            const isOpen = activeMenu === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onMouseEnter={() => openMenu(item.id)}
                onClick={() => {
                  if (item.id === 'faq') {
                    closeAndNavigate(
                      isAuthenticated || pathname !== '/' ? '/faq' : '/#faq'
                    );
                    return;
                  }
                  openMenu(item.id);
                }}
                aria-expanded={isOpen}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  isOpen
                    ? 'bg-[#25272b] text-white'
                    : 'text-slate-300 hover:bg-[#1f2125] hover:text-white'
                }`}
              >
                <span>{item.label}</span>
                {item.dot && (
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[#5ef316] shadow-[0_0_8px_#5ef316]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}

          <div className="mx-1 h-4 w-px bg-[#2c2e33]" aria-hidden="true" />

          <button
            type="button"
            onClick={() => {
              cancelCloseTimer();
              toggleMenu('search');
            }}
            aria-label="Quick search markets and pages"
            aria-expanded={activeMenu === 'search'}
            className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition ${
              activeMenu === 'search'
                ? 'bg-[#5ef316] text-[#08090a]'
                : 'text-slate-300 hover:bg-[#1f2125] hover:text-[#5ef316]'
            }`}
          >
            <Search className="h-3.5 w-3.5" />
          </button>
        </nav>

        {/* Right Actions: Auth or Workspace Controls */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {loading ? (
            <div className="h-8 w-32 animate-pulse rounded-xl bg-[#181a1d]" />
          ) : isAuthenticated ? (
            <>
              <Link
                href="/portfolio"
                className="flex items-center gap-2 rounded-full border border-[#2a2c30] bg-[#141517] px-3.5 py-1.5 text-xs transition hover:border-[#5ef316]/50"
              >
                <Wallet className="h-3.5 w-3.5 text-[#5ef316]" />
                <span className="hidden text-slate-400 sm:inline">Cash:</span>
                <span className="tabular-nums font-semibold text-white">
                  {formatMoney(wallet?.balance || '0', wallet?.currency || 'INR')}
                </span>
              </Link>

              <div className="hidden items-center gap-2 rounded-full border border-[#2a2c30] bg-[#141517] px-3 py-1.5 text-xs sm:flex">
                <span className="font-medium text-slate-200">{user.name}</span>
                {isAdmin && (
                  <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-300 ring-1 ring-amber-500/30">
                    Admin
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="hidden items-center gap-1.5 rounded-full border border-[#2a2c30] bg-[#161719] px-3.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-rose-500/50 hover:text-rose-300 lg:inline-flex"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="rounded-full border border-[#2a2c30] bg-[#161719] px-4 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-[#5ef316]/50 hover:text-white"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="tf-btn-emerald rounded-full px-4 py-1.5 text-xs"
              >
                Sign up for free
              </Link>
            </div>
          )}

          {/* Mobile Drawer Trigger */}
          {!loading && (
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#2a2c30] bg-[#161719] text-slate-300 transition hover:border-[#5ef316]/50 hover:text-white lg:hidden"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Interactive Mega-Menu Panels (Desktop) */}
      {activeMenu && (
        <div className="absolute inset-x-0 top-full hidden lg:block">
          {/* Dim Scrim behind card (z-10) */}
          <div
            aria-hidden="true"
            onClick={() => setActiveMenu(null)}
            onMouseEnter={() => {
              if (activeMenu !== 'search') scheduleClose();
            }}
            className="absolute inset-x-0 top-0 z-10 h-screen bg-black/60 backdrop-blur-[2px]"
          />

          {/* Hover Bridge (pt-2) + Solid Light-Black Card (z-20 above scrim!) */}
          <div
            onMouseEnter={cancelCloseTimer}
            className="relative z-20 mx-auto max-w-4xl px-6 pt-2"
          >
            <div className="rounded-3xl border border-[#2f3237] bg-[#1b1d20] p-6 shadow-[0_28px_70px_rgba(0,0,0,0.95)]">
            {/* 1. TRADING MEGA-MENU */}
            {activeMenu === 'trading' && (
              <div className="grid grid-cols-12 gap-6">
                <div className="relative col-span-4 flex flex-col justify-between overflow-hidden rounded-2xl border border-[#26282b] bg-[#0a0b0c] p-5">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#5ef316]/15 blur-2xl"
                  />
                  <div className="relative flex justify-end">
                    <span className="rounded-xl border border-[#2a2c30] bg-[#161719] px-3 py-1 font-mono text-sm font-bold text-[#5ef316]">
                      +₹14,280
                    </span>
                  </div>
                  <div className="relative mt-8">
                    <h3 className="text-xl font-bold leading-tight text-white">
                      Why TradeForge
                    </h3>
                    <p className="mt-1.5 text-xs text-slate-400">
                      Real-time charts, instant execution &amp; zero-risk virtual portfolio
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        closeAndNavigate(isAuthenticated ? '/' : '/login')
                      }
                      className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#08090a] transition hover:bg-[#5ef316]"
                    >
                      {isAuthenticated ? 'Open Terminal' : 'Launch Terminal'}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="col-span-4 space-y-5 border-r border-[#232528] pr-4">
                  <div>
                    <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                      Trading modes
                    </div>
                    <ul className="mt-2.5 space-y-2">
                      <li>
                        <Link
                          href={isAuthenticated ? '/' : '/login'}
                          onClick={() => setActiveMenu(null)}
                          className="block text-sm font-semibold text-white transition hover:text-[#5ef316]"
                        >
                          Live Trading Terminal
                        </Link>
                      </li>
                      <li>
                        <Link
                          href={isAuthenticated ? '/' : '/#markets'}
                          onClick={() => setActiveMenu(null)}
                          className="block text-sm font-semibold text-white transition hover:text-[#5ef316]"
                        >
                          Crypto Pairs (BTC, ETH, SOL)
                        </Link>
                      </li>
                      <li>
                        <Link
                          href={isAuthenticated ? '/' : '/#markets'}
                          onClick={() => setActiveMenu(null)}
                          className="block text-sm font-semibold text-white transition hover:text-[#5ef316]"
                        >
                          Equities (RELIANCE, TCS, INFY)
                        </Link>
                      </li>
                    </ul>
                  </div>

                  <div>
                    <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                      Smart order engine
                    </div>
                    <ul className="mt-2.5 space-y-2.5">
                      <li className="flex items-start gap-2">
                        <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-[#5ef316]" />
                        <div>
                          <Link
                            href="/order-types"
                            onClick={() => setActiveMenu(null)}
                            className="text-xs font-semibold text-white hover:text-[#5ef316]"
                          >
                            Market &amp; Limit Execution
                          </Link>
                          <p className="text-[11px] text-slate-400">
                            Instant fills or auto-match at target price
                          </p>
                        </div>
                      </li>
                      <li className="flex items-start gap-2">
                        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#5ef316]" />
                        <div>
                          <Link
                            href="/order-types#stop-loss"
                            onClick={() => setActiveMenu(null)}
                            className="text-xs font-semibold text-white hover:text-[#5ef316]"
                          >
                            Stop-Loss &amp; Take-Profit
                          </Link>
                          <p className="text-[11px] text-slate-400">
                            Automated risk protection on live market ticks
                          </p>
                        </div>
                      </li>
                    </ul>
                  </div>
                </div>

                <div className="col-span-4 space-y-5">
                  <div>
                    <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                      Overview
                    </div>
                    <ul className="mt-2.5 space-y-2">
                      <li>
                        <Link
                          href={isAuthenticated ? '/portfolio' : '/login'}
                          onClick={() => setActiveMenu(null)}
                          className="block text-sm font-semibold text-white transition hover:text-[#5ef316]"
                        >
                          Paper Portfolio &amp; Holdings
                        </Link>
                      </li>
                      <li>
                        <Link
                          href={isAuthenticated ? '/portfolio' : '/login'}
                          onClick={() => setActiveMenu(null)}
                          className="block text-sm font-semibold text-white transition hover:text-[#5ef316]"
                        >
                          Trade History Passbook
                        </Link>
                      </li>
                      <li>
                        <Link
                          href={isAuthenticated ? '/portfolio' : '/login'}
                          onClick={() => setActiveMenu(null)}
                          className="block text-sm font-semibold text-white transition hover:text-[#5ef316]"
                        >
                          Top Traders Leaderboard
                        </Link>
                      </li>
                    </ul>
                  </div>

                  {isAdmin && (
                    <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5">
                      <Link
                        href="/admin"
                        onClick={() => setActiveMenu(null)}
                        className="flex items-center gap-2 text-xs font-bold text-amber-300 hover:text-amber-200"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        Admin Governance Panel
                      </Link>
                      <p className="mt-1 text-[11px] text-slate-400">
                        Manage system health &amp; reset trader wallets
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 2. QUANT STUDIO MEGA-MENU */}
            {activeMenu === 'studio' && (
              <div className="grid grid-cols-12 gap-6">
                <div className="col-span-5 space-y-4">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                    Algorithmic workspace
                  </div>
                  <ul className="space-y-3">
                    <li>
                      <Link
                        href={isAuthenticated ? '/strategies' : '/skill-hub'}
                        onClick={() => setActiveMenu(null)}
                        className="flex items-center gap-2.5 text-sm font-semibold text-white transition hover:text-[#5ef316]"
                      >
                        <Bot className="h-4 w-4 text-[#5ef316]" />
                        {isAuthenticated
                          ? 'All Trading Strategies'
                          : 'How Algo Bots Work'}
                      </Link>
                    </li>
                    <li>
                      <Link
                        href={
                          isAuthenticated ? '/strategies' : '/skill-hub#indicators'
                        }
                        onClick={() => setActiveMenu(null)}
                        className="flex items-center gap-2.5 text-sm font-semibold text-white transition hover:text-[#5ef316]"
                      >
                        <BarChart3 className="h-4 w-4 text-[#5ef316]" />
                        SMA &amp; EMA Crossover Bots
                      </Link>
                    </li>
                    <li>
                      <Link
                        href={
                          isAuthenticated ? '/strategies' : '/skill-hub#indicators'
                        }
                        onClick={() => setActiveMenu(null)}
                        className="flex items-center gap-2.5 text-sm font-semibold text-white transition hover:text-[#5ef316]"
                      >
                        <Cpu className="h-4 w-4 text-[#5ef316]" />
                        RSI &amp; Bollinger Bands
                      </Link>
                    </li>
                    <li>
                      <Link
                        href={
                          isAuthenticated
                            ? '/strategies'
                            : '/skill-hub#backtest-metrics'
                        }
                        onClick={() => setActiveMenu(null)}
                        className="flex items-center gap-2.5 text-sm font-semibold text-white transition hover:text-[#5ef316]"
                      >
                        <Layers className="h-4 w-4 text-[#5ef316]" />
                        Historical Backtest Lab
                      </Link>
                    </li>
                  </ul>
                </div>

                <div className="relative col-span-7 flex flex-col justify-between overflow-hidden rounded-2xl border border-[#26282b] bg-[#0a0b0c] p-6">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-10 -right-10 h-48 w-48 rounded-full bg-[#5ef316]/25 blur-3xl"
                  />
                  <div className="relative flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-2xl font-bold leading-tight text-white">
                        Check out
                        <br />
                        Algo Studio
                      </h3>
                      <p className="mt-2 max-w-xs text-xs leading-relaxed text-slate-400">
                        Verify strategies against historical candles, inspect
                        Sharpe ratio &amp; drawdown, and toggle live Auto Bots.
                      </p>
                    </div>
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-[#5ef316]/35 bg-[#11190d] shadow-lg shadow-[#5ef316]/15">
                      <Bot className="h-10 w-10 text-[#5ef316]" />
                    </div>
                  </div>

                  <div className="relative mt-5 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        closeAndNavigate(
                          isAuthenticated ? '/strategies' : '/register'
                        )
                      }
                      className="tf-btn-emerald inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs"
                    >
                      Open Algo Studio
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <span className="font-mono text-[11px] text-[#8bff4d]">
                      1-Click Paper Automation
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* 3. LEARN & SUPPORT MEGA-MENU */}
            {activeMenu === 'learn' && (
              <div className="grid grid-cols-12 gap-6">
                <div className="col-span-7 flex flex-col justify-between">
                  <div className="grid grid-cols-2 gap-6">
                    <div className="border-r border-[#232528] pr-4">
                      <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                        Knowledge base
                      </div>
                      <ul className="mt-3 space-y-2.5">
                        {LEARN_GUIDES.map((guide) => {
                          const selected = selectedGuide.id === guide.id;
                          return (
                            <li key={guide.id}>
                              <Link
                                href={guide.href}
                                onMouseEnter={() => setSelectedGuideId(guide.id)}
                                onClick={() => setActiveMenu(null)}
                                className={`flex w-full items-center gap-2 text-left text-sm font-semibold transition ${
                                  selected
                                    ? 'text-[#5ef316]'
                                    : 'text-white hover:text-[#8bff4d]'
                                }`}
                              >
                                <BookOpen className="h-3.5 w-3.5 shrink-0" />
                                <span>{guide.label}</span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </div>

                    <div>
                      <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                        Get help
                      </div>
                      <ul className="mt-3 space-y-2.5 text-xs text-slate-300">
                        <li>
                          <Link
                            href="/skill-hub"
                            onClick={() => setActiveMenu(null)}
                            className="flex items-start gap-2 transition hover:text-[#5ef316]"
                          >
                            <HelpCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5ef316]" />
                            <span>Step-by-step beginner walkthrough</span>
                          </Link>
                        </li>
                        <li>
                          <Link
                            href="/order-types"
                            onClick={() => setActiveMenu(null)}
                            className="flex items-start gap-2 transition hover:text-[#5ef316]"
                          >
                            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5ef316]" />
                            <span>How Market, Limit, SL &amp; TP work</span>
                          </Link>
                        </li>
                      </ul>
                    </div>
                  </div>

                  {/* Interactive Guide Preview Box */}
                  <div className="mt-5 flex items-end justify-between gap-4 rounded-2xl border border-[#26282b] bg-[#0b0c0e] p-4">
                    <div>
                      <div className="text-xs font-bold text-[#5ef316]">
                        {selectedGuide.title}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">
                        {selectedGuide.summary}
                      </p>
                    </div>
                    <Link
                      href={selectedGuide.href}
                      onClick={() => setActiveMenu(null)}
                      className="shrink-0 rounded-full border border-[#5ef316]/40 bg-[#5ef316]/10 px-3 py-1.5 text-[11px] font-bold text-[#5ef316] transition hover:bg-[#5ef316] hover:text-[#08090a]"
                    >
                      Read guide →
                    </Link>
                  </div>
                </div>

                {/* Right Demo Currency Card */}
                <div className="relative col-span-5 flex flex-col justify-between overflow-hidden rounded-2xl border border-[#2a2c30] bg-gradient-to-br from-[#121410] via-[#0c0d0e] to-[#1d2e0c] p-5">
                  <div>
                    <h3 className="text-2xl font-bold leading-tight text-white">
                      ₹1,00,000 demo
                      <br />
                      paper capital
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-300">
                      A paper trading account allows you to practice trading
                      risk-free with live virtual markets.
                    </p>
                  </div>

                  <div className="mt-6 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        closeAndNavigate(isAuthenticated ? '/' : '/register')
                      }
                      className="rounded-full bg-white px-5 py-2.5 text-xs font-bold text-[#08090a] transition hover:bg-[#5ef316]"
                    >
                      Try demo account
                    </button>
                    <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#5ef316]/40 bg-[#5ef316]/15 font-mono text-base font-bold text-[#5ef316]">
                      ₹
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 4. ABOUT & MARKETS MEGA-MENU */}
            {activeMenu === 'about' && (
              <div className="grid grid-cols-12 gap-6">
                <div className="col-span-4 border-r border-[#232528] pr-4">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                    Supported instruments
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'RELIANCE', 'TCS', 'INFY'].map(
                      (sym) => (
                        <button
                          key={sym}
                          type="button"
                          onClick={() =>
                            closeAndNavigate(isAuthenticated ? '/' : '/#markets')
                          }
                          className="rounded-xl border border-[#26282b] bg-[#0b0c0e] px-3 py-2 text-left text-xs font-semibold text-white transition hover:border-[#5ef316]/60 hover:text-[#5ef316]"
                        >
                          {sym}
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div className="col-span-4 space-y-2.5">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                    Trust &amp; Architecture
                  </div>
                  <ul className="space-y-2.5 text-xs font-semibold text-white">
                    <li>
                      <Link
                        href="/skill-hub"
                        onClick={() => setActiveMenu(null)}
                        className="block transition hover:text-[#5ef316]"
                      >
                        Skill Hub (Beginner Guide)
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/order-types"
                        onClick={() => setActiveMenu(null)}
                        className="block transition hover:text-[#5ef316]"
                      >
                        Order Types Explained
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/#features"
                        onClick={() => setActiveMenu(null)}
                        className="block transition hover:text-[#5ef316]"
                      >
                        Platform Architecture
                      </Link>
                    </li>
                    <li>
                      <Link
                        href={isAuthenticated ? '/portfolio' : '/login'}
                        onClick={() => setActiveMenu(null)}
                        className="block transition hover:text-[#5ef316]"
                      >
                        Trader Leaderboard &amp; Audit Ledger
                      </Link>
                    </li>
                  </ul>
                </div>

                {/* Solid Vivid Parrot-Green Showcase Card (Screenshot #4 style) */}
                <div className="col-span-4 flex flex-col justify-between rounded-2xl bg-[#5ef316] p-5 text-[#08090a]">
                  <div>
                    <h3 className="text-2xl font-extrabold leading-tight text-[#08090a]">
                      Free ₹1,00,000
                      <br />
                      starter balance
                    </h3>
                    <p className="mt-1.5 text-xs font-medium text-[#08090a]/80">
                      Instant paper wallet ready as soon as you sign up.
                    </p>
                  </div>

                  <div className="mt-6 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() =>
                        closeAndNavigate(isAuthenticated ? '/' : '/register')
                      }
                      className="rounded-full bg-[#08090a] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#1b1d20]"
                    >
                      {isAuthenticated ? 'Go to Terminal' : 'Start for free'}
                    </button>
                    <Gift className="h-7 w-7 text-[#08090a]/80" />
                  </div>
                </div>
              </div>
            )}

            {/* 5. FAQ MEGA-MENU */}
            {activeMenu === 'faq' && (
              <div className="grid grid-cols-12 gap-6">
                <div className="col-span-7 space-y-3">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                    Top questions answered
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {FAQ_ITEMS.slice(0, 4).map((faq) => (
                      <button
                        key={faq.id}
                        type="button"
                        onClick={() =>
                          closeAndNavigate(
                            isAuthenticated || pathname !== '/' ? '/faq' : '/#faq'
                          )
                        }
                        className="rounded-xl border border-[#26282b] bg-[#0b0c0e] p-3 text-left transition hover:border-[#5ef316]/60"
                      >
                        <span className="font-mono text-[10px] font-semibold uppercase text-[#5ef316]">
                          {faq.tag}
                        </span>
                        <div className="mt-1 line-clamp-2 text-xs font-semibold text-white">
                          {faq.q}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="col-span-5 flex flex-col justify-between rounded-2xl bg-[#5ef316] p-6 text-[#08090a]">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#08090a]/75">
                      <HelpCircle className="h-3.5 w-3.5" />
                      Help &amp; FAQ
                    </div>
                    <h3 className="mt-2 text-2xl font-extrabold leading-tight text-[#08090a]">
                      Quick answers, zero confusion
                    </h3>
                    <p className="mt-1.5 text-xs font-medium text-[#08090a]/80">
                      Learn how paper capital, live price feeds, limit locking,
                      and automated bots work.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      closeAndNavigate(
                        isAuthenticated || pathname !== '/' ? '/faq' : '/#faq'
                      )
                    }
                    className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#08090a] py-2.5 text-xs font-bold text-white transition hover:bg-[#1b1d20]"
                  >
                    <span>View All FAQs</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#5ef316]" />
                  </button>
                </div>
              </div>
            )}

            {/* 6. FREE ₹1L BONUS PANEL */}
            {activeMenu === 'bonus' && (
              <div className="grid grid-cols-12 items-center gap-6">
                <div className="col-span-7 space-y-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#5ef316]/15 px-3 py-1 text-[11px] font-semibold text-[#5ef316]">
                    <Gift className="h-3.5 w-3.5" />
                    Virtual Starter Capital
                  </span>
                  <h3 className="text-2xl font-bold text-white">
                    Start trading live crypto &amp; equities with ₹1,00,000 free
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-400">
                    Test manual order placement, automated Limit/SL fills, and
                    quantitative backtesting completely risk-free. Zero deposit required.
                  </p>
                  <div className="grid grid-cols-2 gap-2 pt-1 text-xs text-slate-200">
                    <div className="rounded-xl border border-[#26282b] bg-[#0b0c0e] px-3 py-2">
                      ✓ Instant ₹1,00,000 credit
                    </div>
                    <div className="rounded-xl border border-[#26282b] bg-[#0b0c0e] px-3 py-2">
                      ✓ Unlimited backtest runs
                    </div>
                  </div>
                </div>

                <div className="col-span-5 flex flex-col justify-between rounded-2xl bg-[#5ef316] p-6 text-[#08090a]">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-[#08090a]/70">
                      Zero Real Risk
                    </div>
                    <div className="mt-1 text-3xl font-extrabold">₹1,00,000</div>
                    <div className="mt-1 text-xs font-semibold text-[#08090a]/80">
                      Paper Trading Wallet
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      closeAndNavigate(
                        isAuthenticated ? '/portfolio' : '/register'
                      )
                    }
                    className="mt-6 w-full rounded-full bg-[#08090a] py-2.5 text-xs font-bold text-white transition hover:bg-[#1b1d20]"
                  >
                    {isAuthenticated ? 'View My Wallet' : 'Claim Free Capital'}
                  </button>
                </div>
              </div>
            )}

            {/* 6. QUICK SEARCH POPOVER */}
            {activeMenu === 'search' && (
              <div className="space-y-4">
                <div className="relative">
                  <Search className="absolute left-4 top-3.5 h-4 w-4 text-[#5ef316]" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search markets (BTC, RELIANCE), indicators (RSI, SMA), or workspace..."
                    className="w-full rounded-2xl border border-[#2c2e33] bg-[#0a0b0c] py-3 pl-11 pr-4 text-sm text-white placeholder-slate-500 outline-none transition focus:border-[#5ef316]"
                  />
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                  {filteredResults.map((item) => (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() =>
                        closeAndNavigate(
                          isAuthenticated ? item.authHref : item.href
                        )
                      }
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#242629] bg-[#0b0c0e] px-3.5 py-2.5 text-left transition hover:border-[#5ef316]/60 hover:bg-[#181a1d]"
                    >
                      <span className="truncate text-xs font-semibold text-white">
                        {item.title}
                      </span>
                      <span className="shrink-0 rounded bg-[#5ef316]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#5ef316]">
                        {item.category}
                      </span>
                    </button>
                  ))}
                  {filteredResults.length === 0 && (
                    <p className="col-span-full py-3 text-center text-xs text-slate-400">
                      No matching markets or tools found for &ldquo;{searchQuery}&rdquo;.
                    </p>
                  )}
                </div>
              </div>
            )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {!loading && mobileOpen && (
        <div className="border-t border-[#242629] bg-[#16181b] px-4 py-4 lg:hidden">
          {isAuthenticated ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-xl border border-[#242629] bg-[#141517] px-3 py-2 text-xs">
                <span className="font-medium text-slate-200">{user.name}</span>
                {isAdmin && (
                  <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-amber-300">
                    Admin
                  </span>
                )}
              </div>
              <nav className="grid grid-cols-1 gap-1.5">
                {workspaceMobileLinks.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition ${
                        active
                          ? 'bg-[#1c1e22] text-white ring-1 ring-[#5ef316]/45'
                          : 'text-slate-300 hover:bg-[#161719]'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 ${active ? 'text-[#5ef316]' : ''}`}
                      />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#2a2c30] bg-[#161719] px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-rose-500/50 hover:text-rose-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Logout</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/skill-hub"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between rounded-xl border border-[#242629] bg-[#141517] px-3 py-2.5 text-xs font-semibold text-white"
                >
                  <span>Skill Hub</span>
                  <ChevronDown className="-rotate-90 h-3.5 w-3.5 text-[#5ef316]" />
                </Link>
                <Link
                  href="/order-types"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between rounded-xl border border-[#242629] bg-[#141517] px-3 py-2.5 text-xs font-semibold text-white"
                >
                  <span>Order Types</span>
                  <ChevronDown className="-rotate-90 h-3.5 w-3.5 text-[#5ef316]" />
                </Link>
                <Link
                  href="/#markets"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between rounded-xl border border-[#242629] bg-[#141517] px-3 py-2.5 text-xs font-semibold text-white"
                >
                  <span>Markets</span>
                  <ChevronDown className="-rotate-90 h-3.5 w-3.5 text-[#5ef316]" />
                </Link>
                <Link
                  href="/faq"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between rounded-xl border border-[#242629] bg-[#141517] px-3 py-2.5 text-xs font-semibold text-white"
                >
                  <span>FAQ</span>
                  <ChevronDown className="-rotate-90 h-3.5 w-3.5 text-[#5ef316]" />
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="col-span-2 flex items-center justify-between rounded-xl bg-[#5ef316] px-3 py-2.5 text-xs font-bold text-[#08090a]"
                >
                  <span>Free ₹1L Demo Wallet</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
