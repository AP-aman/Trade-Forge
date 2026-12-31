'use client';

import Link from 'next/link';
import { ArrowLeft, ArrowRight, BookOpen } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import FaqAccordion from '@/components/FaqAccordion';

export default function FaqPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="mx-auto max-w-6xl space-y-10 py-6">
      {/* Top Aurora Header Banner */}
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

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            TradeForge FAQ &amp; Platform Answers
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
            Clear answers about virtual paper capital, live WebSocket market
            feeds, order execution, automated bots, and Google Sign-In.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href={isAuthenticated ? '/' : '/register'}
              className="tf-btn-emerald inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs"
            >
              <span>
                {isAuthenticated ? 'Open Live Terminal' : 'Claim Free ₹1,00,000'}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/skill-hub"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#2c2e33] bg-[#181a1d] px-5 py-2.5 text-xs font-semibold text-white transition hover:border-[#5ef316]/60 hover:text-[#5ef316]"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#5ef316]" />
              <span>Beginner Skill Hub</span>
            </Link>
          </div>
        </div>
      </section>

      <FaqAccordion compact />
    </div>
  );
}
