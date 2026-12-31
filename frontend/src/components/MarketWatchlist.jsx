'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Radio, Search } from 'lucide-react';
import { formatPercent, formatPrice, isNegative, isPositive } from '@/lib/format';

const CATEGORY_TABS = [
  { id: 'ALL', label: 'All' },
  { id: 'CRYPTO', label: 'Crypto' },
  { id: 'STOCK', label: 'Equities' },
];

function buildSparkPoints(history = [], currentPrice, changePct) {
  const numeric = history.filter((v) => Number.isFinite(v));
  if (numeric.length >= 3) return numeric.slice(-10);

  const cur = Number(currentPrice) || 100;
  const chg = Number(changePct) || 0;
  const start = cur / (1 + chg / 100 || 1);
  const mid1 = start + (cur - start) * 0.35;
  const mid2 = start + (cur - start) * 0.62;
  const mid3 = start + (cur - start) * 0.52;
  return [start, mid1, mid2, mid3, cur];
}

function MicroSparkline({ points, positive, negative }) {
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const w = 48;
  const h = 18;
  const coords = points
    .map((val, idx) => {
      const x = (idx / Math.max(1, points.length - 1)) * w;
      const y = h - 2 - ((val - min) / range) * (h - 4);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const strokeColor = positive ? '#5ef316' : negative ? '#f43f5e' : '#64748b';

  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      fill="none"
      aria-hidden="true"
      className="shrink-0 opacity-90"
    >
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={coords}
      />
    </svg>
  );
}

export default function MarketWatchlist({
  prices = [],
  selectedSymbol,
  onSelectSymbol,
  wsStatus,
}) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('ALL');
  const [flashMap, setFlashMap] = useState({});
  const prevPricesRef = useRef({});
  const sparkHistoryRef = useRef({});

  useEffect(() => {
    const flashes = {};
    for (const tick of prices) {
      const num = Number(tick.price);
      if (!Number.isFinite(num)) continue;

      const hist = sparkHistoryRef.current[tick.symbol] || [];
      if (hist[hist.length - 1] !== num) {
        sparkHistoryRef.current[tick.symbol] = [...hist.slice(-9), num];
      }

      const prev = prevPricesRef.current[tick.symbol];
      if (prev !== undefined && num !== prev) {
        flashes[tick.symbol] = num > prev ? 'up' : 'down';
      }
      prevPricesRef.current[tick.symbol] = num;
    }

    if (Object.keys(flashes).length > 0) {
      setFlashMap((prev) => ({ ...prev, ...flashes }));
      const timer = window.setTimeout(() => {
        setFlashMap((prev) => {
          const next = { ...prev };
          for (const sym of Object.keys(flashes)) {
            delete next[sym];
          }
          return next;
        });
      }, 320);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [prices]);

  const filteredPrices = useMemo(() => {
    const q = query.trim().toLowerCase();
    return prices.filter((tick) => {
      if (category !== 'ALL' && tick.assetClass !== category) return false;
      if (!q) return true;
      return (
        tick.symbol.toLowerCase().includes(q) ||
        (tick.name || '').toLowerCase().includes(q)
      );
    });
  }, [prices, query, category]);

  const statusStyles =
    wsStatus === 'connected'
      ? 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30'
      : wsStatus === 'reconnecting' || wsStatus === 'connecting'
        ? 'bg-amber-500/15 text-amber-300 ring-amber-500/30'
        : 'bg-rose-500/15 text-rose-300 ring-rose-500/30';

  return (
    <section className="tf-card flex flex-col overflow-hidden">
      <div className="border-b border-[#232528] px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-white">Market Watch</h2>
            <p className="text-[11px] text-slate-400">Live market price stream</p>
          </div>
          <span
            aria-live="polite"
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ring-1 ${statusStyles}`}
          >
            <Radio className="h-3 w-3" />
            {wsStatus === 'connected' ? 'Live' : wsStatus}
          </span>
        </div>

        {/* Instant Watchlist Search & Asset-Class Tabs */}
        <div className="mt-3 space-y-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter ticker or name..."
              aria-label="Filter market watchlist"
              className="w-full rounded-xl border border-[#25272b] bg-[#0b0c0e] py-1.5 pl-8 pr-3 text-xs text-white placeholder-slate-500 outline-none transition focus:border-[#5ef316]/60"
            />
          </div>
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#232528] bg-[#0a0b0c] p-0.5">
            {CATEGORY_TABS.map((tab) => {
              const active = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategory(tab.id)}
                  className={`rounded-lg py-1 text-[11px] font-semibold transition ${
                    active
                      ? 'bg-[#1a1d20] text-[#5ef316] ring-1 ring-[#5ef316]/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="divide-y divide-[#202226]">
        {prices.length === 0 ? (
          <div className="px-4 py-8 text-center text-xs text-slate-400">
            {wsStatus === 'disconnected'
              ? 'Market stream paused — retrying connection automatically...'
              : 'Connecting to market feed...'}
          </div>
        ) : filteredPrices.length === 0 ? (
          <div className="px-4 py-8 text-center text-xs text-slate-400">
            No instruments match &ldquo;{query}&rdquo;.
          </div>
        ) : (
          filteredPrices.map((tick) => {
            const active = tick.symbol === selectedSymbol;
            const pos = isPositive(tick.changePercent24h);
            const neg = isNegative(tick.changePercent24h);
            const flash = flashMap[tick.symbol];
            const sparkPoints = buildSparkPoints(
              sparkHistoryRef.current[tick.symbol],
              tick.price,
              tick.changePercent24h
            );

            return (
              <button
                key={tick.symbol}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectSymbol(tick.symbol)}
                className={`flex w-full items-center justify-between gap-2 px-4 py-3 text-left transition ${
                  active
                    ? 'bg-emerald-500/10 ring-1 ring-inset ring-emerald-500/35'
                    : flash === 'up'
                      ? 'bg-emerald-500/[0.08]'
                      : flash === 'down'
                        ? 'bg-rose-500/[0.08]'
                        : 'hover:bg-[#181a1d]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-semibold text-white">
                      {tick.symbol}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase ${
                        tick.isSimulated
                          ? 'bg-[#202226] text-slate-300'
                          : 'bg-emerald-500/15 text-emerald-300'
                      }`}
                    >
                      {tick.isSimulated ? 'SIM' : 'LIVE'}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-slate-400">
                    {tick.name}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <MicroSparkline points={sparkPoints} positive={pos} negative={neg} />
                  <div className="text-right">
                    <div
                      className={`tabular-nums text-sm font-semibold transition-colors ${
                        flash === 'up'
                          ? 'text-[#5ef316]'
                          : flash === 'down'
                            ? 'text-rose-400'
                            : 'text-white'
                      }`}
                    >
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
                      {pos ? '▲ ' : neg ? '▼ ' : ''}
                      {formatPercent(tick.changePercent24h)}
                    </div>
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
