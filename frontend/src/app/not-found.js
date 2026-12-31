'use client';

import Link from 'next/link';
import { ArrowLeft, SearchX } from 'lucide-react';
import { TradeForgeMark } from '@/components/TradeForgeLogo';

export default function NotFound() {
  return (
    <div className="mx-auto my-14 max-w-lg rounded-3xl border border-[#26282b] bg-[#121315] p-8 text-center shadow-2xl">
      <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[#5ef316]/35 bg-[#0b0d0e]">
        <TradeForgeMark size={28} />
      </div>
      <div className="inline-flex items-center gap-1.5 rounded-full border border-[#26282b] bg-[#08090a] px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-slate-400">
        <SearchX className="h-3.5 w-3.5 text-[#5ef316]" />
        <span>404 · Route Not Found</span>
      </div>
      <h1 className="mt-4 text-2xl font-extrabold text-white">
        This page doesn&apos;t exist on TradeForge
      </h1>
      <p className="mt-2 text-xs leading-relaxed text-slate-400">
        The market or route you tried to open has moved or isn&apos;t available.
        Return to the live workspace or browse our beginner Skill Hub.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="tf-btn-emerald inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Terminal
        </Link>
        <Link
          href="/skill-hub"
          className="rounded-full border border-[#2a2c30] bg-[#08090a] px-5 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-[#5ef316]/50 hover:text-white"
        >
          Open Skill Hub
        </Link>
      </div>
    </div>
  );
}
