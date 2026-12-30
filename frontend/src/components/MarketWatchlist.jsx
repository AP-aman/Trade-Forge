'use client';

import { Radio } from 'lucide-react';
import { formatPercent, formatPrice, isNegative, isPositive } from '@/lib/format';

export default function MarketWatchlist({
  prices = [],
  selectedSymbol,
  onSelectSymbol,
  wsStatus,
}) {
  const statusStyles =
    wsStatus === 'connected'
      ? 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30'
      : wsStatus === 'reconnecting' || wsStatus === 'connecting'
        ? 'bg-amber-500/15 text-amber-300 ring-amber-500/30'
        : 'bg-rose-500/15 text-rose-300 ring-rose-500/30';

  return (
    <section className="tf-card flex flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-[#1d2532] px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-white">Market Watch</h2>
          <p className="text-[11px] text-slate-400">Live market price stream</p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ring-1 ${statusStyles}`}
        >
          <Radio className="h-3 w-3" />
          {wsStatus === 'connected' ? 'Live' : wsStatus}
        </span>
      </div>

      <div className="divide-y divide-[#18202c]">
        {prices.length === 0 ? (
          <div className="px-4 py-8 text-center text-xs text-slate-400">
            Connecting to market feed...
          </div>
        ) : (
          prices.map((tick) => {
            const active = tick.symbol === selectedSymbol;
            const pos = isPositive(tick.changePercent24h);
            const neg = isNegative(tick.changePercent24h);

            return (
              <button
                key={tick.symbol}
                type="button"
                onClick={() => onSelectSymbol(tick.symbol)}
                className={`flex w-full items-center justify-between px-4 py-3 text-left transition ${
                  active
                    ? 'bg-emerald-500/10 ring-1 ring-inset ring-emerald-500/35'
                    : 'hover:bg-[#161b23]'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-white">
                      {tick.symbol}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase ${
                        tick.isSimulated
                          ? 'bg-[#1c232e] text-slate-300'
                          : 'bg-emerald-500/15 text-emerald-300'
                      }`}
                    >
                      {tick.isSimulated ? 'SIM' : 'LIVE'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-400">{tick.name}</p>
                </div>

                <div className="text-right">
                  <div className="tabular-nums text-sm font-semibold text-white">
                    {formatPrice(tick.price)}
                    <span className="ml-1 text-[10px] font-normal text-slate-400">
                      {tick.quoteCurrency}
                    </span>
                  </div>
                  <div
                    className={`tabular-nums text-xs font-medium ${
                      pos
                        ? 'text-emerald-400'
                        : neg
                          ? 'text-rose-400'
                          : 'text-slate-400'
                    }`}
                  >
                    {formatPercent(tick.changePercent24h)}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </section>
  );
}
