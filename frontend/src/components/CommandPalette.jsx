'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { CornerDownLeft, Search, X } from 'lucide-react';

export default function CommandPalette({
  isOpen,
  onClose,
  items,
  isAuthenticated,
  onSelect,
}) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 8);
    return items
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [items, query]);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setActiveIndex(0);
      return undefined;
    }
    const t = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(t);
  }, [isOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!isOpen) return null;

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filtered.length > 0) {
        setActiveIndex((prev) => (prev + 1) % filtered.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filtered.length > 0) {
        setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const chosen = filtered[activeIndex];
      if (chosen) {
        onSelect(isAuthenticated ? chosen.authHref : chosen.href);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="TradeForge command palette"
      className="fixed inset-0 z-[70] flex items-start justify-center bg-black/70 px-4 pt-20 backdrop-blur-sm sm:pt-24"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-[#2f3338] bg-[#141618] shadow-[0_28px_80px_rgba(0,0,0,0.85)]">
        {/* Top Search Bar */}
        <div className="flex items-center gap-3 border-b border-[#25282c] px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-[#5ef316]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Jump to market (BTC, RELIANCE), Algo Studio, Order Types, or FAQ..."
            className="w-full bg-transparent text-sm text-white placeholder-slate-500 outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="rounded-lg border border-[#2a2c30] bg-[#1b1d20] p-1 text-slate-400 transition hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-80 overflow-y-auto p-2.5">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No matching markets, tools, or guides for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <ul className="space-y-1">
              {filtered.map((item, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <li key={item.title}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() =>
                        onSelect(isAuthenticated ? item.authHref : item.href)
                      }
                      className={`flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition ${
                        isSelected
                          ? 'bg-[#1d221c] ring-1 ring-[#5ef316]/55'
                          : 'hover:bg-[#1a1c1f]'
                      }`}
                    >
                      <span className="truncate text-xs font-semibold text-white">
                        {item.title}
                      </span>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="rounded bg-[#5ef316]/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#5ef316]">
                          {item.category}
                        </span>
                        {isSelected && (
                          <CornerDownLeft className="h-3.5 w-3.5 text-[#5ef316]" />
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Keyboard Shortcut Footer */}
        <div className="flex items-center justify-between border-t border-[#23262a] bg-[#0e1012] px-4 py-2 font-mono text-[10px] text-slate-500">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Open</span>
            <span>Esc Close</span>
          </div>
          <span className="text-[#5ef316]/80">TradeForge Quick Jump</span>
        </div>
      </div>
    </div>
  );
}
