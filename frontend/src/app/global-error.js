'use client';

export default function GlobalError({ error, reset }) {
  return (
    <html lang="en" className="dark">
      <body className="flex min-h-screen items-center justify-center bg-[#08090a] p-6 text-slate-100 antialiased">
        <div className="w-full max-w-md rounded-3xl border border-[#26282b] bg-[#121315] p-8 text-center shadow-2xl">
          <h1 className="text-xl font-extrabold text-white">
            TradeForge encountered an unexpected error
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            {error?.message || 'A root application fault occurred. Reload to recover cleanly.'}
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="mt-6 rounded-full bg-[#5ef316] px-6 py-2.5 text-xs font-bold text-[#08090a] transition hover:bg-[#8bff4d]"
          >
            Reload Workspace
          </button>
        </div>
      </body>
    </html>
  );
}
