'use client';

import { useId } from 'react';

/**
 * Custom TradeForge monogram SVG (italic T + F + Breakout Arrow)
 * themed in Matte Carbon + metallic silver & Parrot Green (#5ef316).
 */
export function TradeForgeMark({
  size = 28,
  variant = 'default',
  className = '',
}) {
  const uid = useId().replace(/:/g, '');
  const tGradId = `tf-t-${uid}`;
  const fGradId = `tf-f-${uid}`;

  const tStart = variant === 'inverse' ? '#1e293b' : '#cbd5e1';
  const tEnd = variant === 'inverse' ? '#08090a' : '#ffffff';
  const fStart = variant === 'inverse' ? '#08090a' : '#36b505';
  const fMid = variant === 'inverse' ? '#0f172a' : '#5ef316';
  const fEnd = variant === 'inverse' ? '#162415' : '#9eff6b';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`tf-logo ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={tGradId} x1="8" y1="81" x2="62" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={tStart} />
          <stop offset="100%" stopColor={tEnd} />
        </linearGradient>
        <linearGradient id={fGradId} x1="26" y1="95" x2="93" y2="6" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={fStart} />
          <stop offset="55%" stopColor={fMid} />
          <stop offset="100%" stopColor={fEnd} />
        </linearGradient>
      </defs>

      {/* Slanted Metallic T */}
      <path
        className="tf-logo-t"
        d="M8 35L18 25H62L53 35H38.5L29.5 72.5L17 81L28 35H8Z"
        fill={`url(#${tGradId})`}
      />

      {/* Slanted Parrot-Green F */}
      <path
        className="tf-logo-f"
        d="M39.5 39H77.5L70 48H45.5L43.8 55.5H64L58 63H42L37 84L26 95L39.5 39Z"
        fill={`url(#${fGradId})`}
      />

      {/* Breakout Arrow */}
      <path
        className="tf-logo-arrow"
        d="M54 34.5L74.5 16.5L67 12.5L93 6L84.5 31.5L81.5 23L61.5 41Z"
        fill={`url(#${fGradId})`}
      />
    </svg>
  );
}

/**
 * Full TradeForge Brand Lockup with TF Emblem, Wordmark & optional "TRADE • ANALYZE • GROW" tagline.
 */
export function TradeForgeBrandLockup({
  size = 34,
  showTagline = false,
  className = '',
}) {
  return (
    <div className={`group inline-flex cursor-pointer items-center gap-3 ${className}`}>
      <TradeForgeMark size={size} />
      <div className="text-left">
        <div className="text-xl font-extrabold leading-none tracking-tight text-white">
          Trade<span className="text-[#5ef316] transition-colors duration-300 group-hover:text-[#8bff4d]">Forge</span>
        </div>
        {showTagline && (
          <div className="mt-1.5">
            <div className="flex items-center gap-1.5 font-mono text-[9px] font-semibold uppercase tracking-[0.22em] text-slate-400">
              <span>Trade</span>
              <span className="h-1 w-1 rounded-full bg-[#5ef316] transition-transform duration-300 group-hover:scale-125" />
              <span>Analyze</span>
              <span className="h-1 w-1 rounded-full bg-[#5ef316] transition-transform duration-300 group-hover:scale-125" />
              <span>Grow</span>
            </div>
            <div className="mt-1 h-[1.5px] w-full origin-left bg-gradient-to-r from-[#5ef316] via-[#5ef316]/60 to-transparent transition-all duration-300 group-hover:scale-x-105 group-hover:shadow-[0_0_8px_rgba(94,243,22,0.75)]" />
          </div>
        )}
      </div>
    </div>
  );
}
