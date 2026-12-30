'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  Bot,
  Briefcase,
  CandlestickChart,
  LogOut,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { formatMoney } from '@/lib/format';

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, wallet, isAuthenticated, isAdmin, loading, logout } = useAuth();

  const workspaceItems = [
    { href: '/', label: 'Terminal', icon: CandlestickChart },
    { href: '/portfolio', label: 'Portfolio', icon: Briefcase },
    { href: '/strategies', label: 'Algo Studio', icon: Bot },
  ];

  if (isAdmin) {
    workspaceItems.push({ href: '/admin', label: 'Admin', icon: ShieldCheck });
  }

  const publicLinks = [
    { href: '/#markets', label: 'Markets' },
    { href: '/#features', label: 'Features' },
    { href: '/#algo-quant', label: 'Algo Quant' },
  ];

  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#1d2532] bg-[#080b10]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 text-slate-950 shadow-md shadow-emerald-500/25">
              <Activity className="h-4 w-4 stroke-[2.5]" />
            </div>
            <div className="flex items-center">
              <span className="text-base font-bold tracking-tight text-white">
                Trade<span className="text-emerald-400">Forge</span>
              </span>
              <span className="ml-2 hidden rounded-md border border-[#242e3e] bg-[#141922] px-1.5 py-0.5 text-[10px] font-medium text-slate-400 sm:inline-block">
                PAPER QUANT
              </span>
            </div>
          </Link>

          {!loading && isAuthenticated ? (
            <nav className="flex items-center gap-1">
              {workspaceItems.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium transition ${
                      active
                        ? 'bg-[#161c25] text-white ring-1 ring-emerald-500/35'
                        : 'text-slate-400 hover:bg-[#131820] hover:text-slate-200'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 ${active ? 'text-emerald-400' : ''}`}
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          ) : !loading ? (
            <nav className="hidden items-center gap-6 sm:flex">
              {publicLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="text-xs font-medium text-slate-300 transition hover:text-emerald-400"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          ) : null}
        </div>

        <div className="flex items-center gap-3">
          {loading ? (
            <div className="h-8 w-32 animate-pulse rounded-xl bg-[#161b23]" />
          ) : isAuthenticated ? (
            <>
              <Link
                href="/portfolio"
                className="flex items-center gap-2 rounded-xl border border-[#222c3c] bg-[#0e1218] px-3 py-1.5 text-xs transition hover:border-emerald-500/40"
              >
                <Wallet className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-slate-400">Cash:</span>
                <span className="tabular-nums font-semibold text-white">
                  {formatMoney(wallet?.balance || '0', wallet?.currency || 'INR')}
                </span>
              </Link>

              <div className="hidden items-center gap-2 rounded-xl border border-[#222c3c] bg-[#0e1218] px-3 py-1.5 text-xs sm:flex">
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
                className="flex items-center gap-1.5 rounded-xl border border-[#242e3e] bg-[#161b23] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-rose-500/40 hover:text-rose-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link
                href="/login"
                className="rounded-xl border border-[#242e3e] bg-[#161b23] px-4 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-emerald-500/40 hover:text-white"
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
        </div>
      </div>
    </header>
  );
}
