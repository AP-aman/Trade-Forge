'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default function AppError({ error, reset }) {
  useEffect(() => {
    if (error) {
      console.error('TradeForge route boundary caught error:', error);
    }
  }, [error]);

  return (
    <div className="mx-auto my-14 max-w-lg rounded-3xl border border-[#26282b] bg-[#121315] p-8 text-center shadow-2xl">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-500/40 bg-rose-500/15 text-rose-400">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h1 className="mt-4 text-xl font-extrabold text-white">
        Something went wrong in this view
      </h1>
      <p className="mt-2 text-xs leading-relaxed text-slate-400">
        Your account and paper wallet ledger are unaffected. Retry rendering this
        section or head back to the terminal.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="tf-btn-emerald inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Try Again
        </button>
        <Link
          href="/"
          className="rounded-full border border-[#2a2c30] bg-[#08090a] px-5 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-[#5ef316]/50 hover:text-white"
        >
          Go to Home
        </Link>
      </div>
    </div>
  );
}
