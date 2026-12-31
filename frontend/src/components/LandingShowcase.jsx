'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Laptop,
  Monitor,
  Smartphone,
  Tablet,
} from 'lucide-react';
import { TradeForgeMark } from '@/components/TradeForgeLogo';
import { usePriceStream } from '@/hooks/usePriceStream';
import { formatPercent, formatPrice, isNegative, isPositive } from '@/lib/format';
import HeroInteractiveTerminal from '@/components/HeroInteractiveTerminal';
import BentoFeatureShowcase from '@/components/BentoFeatureShowcase';
import RiskCalculatorSection from '@/components/RiskCalculatorSection';
import { MagneticAction } from '@/components/SpotlightCard';
import FaqAccordion from '@/components/FaqAccordion';

const PREVIEW_CANDLES = [
  { x: 18, yTop: 62, yBot: 94, bull: false },
  { x: 38, yTop: 70, yBot: 108, bull: false },
  { x: 58, yTop: 76, yBot: 102, bull: true },
  { x: 78, yTop: 58, yBot: 86, bull: true },
  { x: 98, yTop: 46, yBot: 74, bull: true },
  { x: 118, yTop: 52, yBot: 72, bull: false },
  { x: 138, yTop: 34, yBot: 64, bull: true },
  { x: 158, yTop: 24, yBot: 48, bull: true },
  { x: 178, yTop: 18, yBot: 42, bull: true },
  { x: 198, yTop: 28, yBot: 50, bull: false },
  { x: 218, yTop: 14, yBot: 36, bull: true },
];

const PLATFORMS = [
  { id: 'Web App', icon: Laptop, badge: 'Instant Browser Terminal' },
  { id: 'Desktop', icon: Monitor, badge: 'Full Widescreen Workspace' },
  { id: 'Mobile', icon: Smartphone, badge: 'Trade Anywhere on Phone' },
  { id: 'Tablet', icon: Tablet, badge: 'Touch-Ready Charts' },
];

export default function LandingShowcase() {
  const { priceList } = usePriceStream();
  const [selectedDevice, setSelectedDevice] = useState('Web App');
  const [activeStep, setActiveStep] = useState(0);
  const [hoveredStep, setHoveredStep] = useState(null);

  useEffect(() => {
    if (hoveredStep !== null) return undefined;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      setActiveStep((prev) => (prev + 1) % 3);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [hoveredStep]);

  const highlightedStep = hoveredStep !== null ? hoveredStep : activeStep;
  const activePlatform =
    PLATFORMS.find((p) => p.id === selectedDevice) || PLATFORMS[0];

  return (
    <div className="space-y-20 pb-4">
      {/* Live Market Ticker Strip — Seamless Infinite Marquee */}
      <section
        id="markets"
        className="tf-marquee-wrap relative overflow-hidden rounded-xl border border-[#232528] bg-[#0c0d0e]/95 py-2.5"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-[#0c0d0e] to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-[#0c0d0e] to-transparent"
        />

        {priceList.length === 0 ? (
          <div className="tf-marquee-track text-xs text-slate-400">
            {[0, 1].map((dup) => (
              <div
                key={`connecting-${dup}`}
                aria-hidden={dup === 1}
                className="flex shrink-0 items-center gap-8 pr-8"
              >
                {[
                  'BTCUSDT · Live Crypto',
                  'ETHUSDT · Live Crypto',
                  'SOLUSDT · Live Crypto',
                  'RELIANCE · Indian Equity',
                  'TCS · Indian Equity',
                  'INFY · Indian Equity',
                  'SMA / EMA / RSI / Bollinger',
                ].map((label, i) => (
                  <span key={`${dup}-${i}`} className="inline-flex items-center gap-2 whitespace-nowrap">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#5ef316]" />
                    <span>{label}</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        ) : (
          <div className="tf-marquee-track text-xs">
            {[0, 1].map((half) => (
              <div
                key={`half-${half}`}
                aria-hidden={half === 1}
                className="flex shrink-0 items-center gap-8 pr-8"
              >
                {[...priceList, ...priceList].map((tick, idx) => {
                  const pos = isPositive(tick.changePercent24h);
                  const neg = isNegative(tick.changePercent24h);
                  return (
                    <div
                      key={`${half}-${idx}-${tick.symbol}`}
                      className="flex items-center gap-2 whitespace-nowrap"
                    >
                      <span className="font-semibold text-slate-200">
                        {tick.symbol}
                      </span>
                      <span className="tabular-nums text-slate-300">
                        {formatPrice(tick.price)}
                      </span>
                      <span
                        className={`tabular-nums font-semibold ${
                          pos
                            ? 'text-emerald-400'
                            : neg
                              ? 'text-rose-400'
                              : 'text-slate-400'
                        }`}
                      >
                        {formatPercent(tick.changePercent24h)}
                      </span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Interactive Hero Mini Trading Sandbox */}
      <HeroInteractiveTerminal />

      {/* Spotlight Capability Pillars + Interactive Bento Charts & Strategy Lab */}
      <BentoFeatureShowcase />

      {/* Interactive Capital & Risk-to-Reward Simulator */}
      <RiskCalculatorSection />

      {/* SECTION 3 (Image 3): "Any device" Wide Card + Centered Open Demo Account CTA */}
      <section className="mx-auto max-w-5xl space-y-8">
        <div className="relative grid grid-cols-1 items-center gap-8 overflow-hidden rounded-3xl border border-[#26282b] bg-[#141517] lg:grid-cols-12">
          {/* Left Copy & Interactive Device Chips */}
          <div className="p-8 text-center lg:col-span-5 lg:p-10 lg:text-left">
            <h2 className="text-3xl font-extrabold tracking-tight text-white">
              Any device
            </h2>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-400 sm:text-sm">
              One trading platform for mobile, web and desktop, with your
              paper portfolio &amp; algo bots always in sync.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-2.5">
              {PLATFORMS.map((p) => {
                const Icon = p.icon;
                const active = selectedDevice === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedDevice(p.id)}
                    className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                      active
                        ? 'border-[#5ef316] bg-[#1b2217] text-[#5ef316]'
                        : 'border-[#2a2c30] bg-[#1d1f23] text-slate-200 hover:border-[#3c4047] hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{p.id}</span>
                  </button>
                );
              })}
            </div>

            <p className="mt-3 font-mono text-[11px] text-[#8bff4d]">
              {activePlatform.badge}
            </p>
          </div>

          {/* Right Layered Desktop + Mobile Preview Mockup */}
          <div className="relative px-4 pt-4 sm:px-8 lg:col-span-7 lg:pr-0 lg:pt-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-8 top-6 h-56 w-56 rounded-full bg-amber-500/20 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 right-10 h-44 w-44 rounded-full bg-[#5ef316]/15 blur-3xl"
            />

            <div className="relative">
              {/* Desktop Browser Terminal Frame */}
              <div className="rounded-t-2xl border border-b-0 border-[#2f3237] bg-[#0a0b0d] p-4 shadow-2xl">
                <div className="flex items-center justify-between border-b border-[#202226] pb-2.5 text-[10px]">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white">TradeForge</span>
                    <span className="rounded bg-[#1a1c1f] px-2 py-0.5 text-slate-300">
                      BTCUSDT
                    </span>
                    <span className="rounded bg-[#5ef316]/15 px-2 py-0.5 font-semibold text-[#5ef316]">
                      {selectedDevice}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums font-bold text-white">
                      ₹1,00,000.00
                    </span>
                    <span className="rounded bg-[#5ef316] px-2 py-0.5 font-bold text-[#08090a]">
                      Paper
                    </span>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-12 gap-3">
                  <div className="col-span-8 rounded-xl border border-[#1d1f23] bg-[#070809] p-2">
                    <svg viewBox="0 0 220 96" className="h-28 w-full" aria-hidden="true">
                      {PREVIEW_CANDLES.map((c) => {
                        const color = c.bull ? '#5ef316' : '#f43f5e';
                        return (
                          <g key={`d-${c.x}`}>
                            <line
                              x1={c.x}
                              y1={Math.max(4, c.yTop - 12)}
                              x2={c.x}
                              y2={Math.min(92, c.yBot - 6)}
                              stroke={color}
                              strokeWidth="1.4"
                            />
                            <rect
                              x={c.x - 4}
                              y={Math.max(6, c.yTop - 6)}
                              width="8"
                              height={Math.max(10, c.yBot - c.yTop)}
                              rx="1"
                              fill={color}
                            />
                          </g>
                        );
                      })}
                    </svg>
                  </div>

                  <div className="col-span-4 flex flex-col justify-between rounded-xl border border-[#1d1f23] bg-[#0b0c0e] p-2 text-[10px]">
                    <div>
                      <div className="text-slate-400">Order Qty</div>
                      <div className="mt-1 rounded border border-[#26282b] bg-[#141517] px-2 py-1 font-mono text-white">
                        0.05 BTC
                      </div>
                    </div>
                    <div className="mt-2 space-y-1.5">
                      <div className="rounded bg-[#5ef316] py-1.5 text-center font-bold text-[#08090a]">
                        BUY
                      </div>
                      <div className="rounded bg-rose-500 py-1.5 text-center font-bold text-white">
                        SELL
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Overlapping Mobile Device Frame */}
              <div className="mt-4 rounded-2xl border-2 border-[#34363b] bg-[#08090a] p-3 shadow-2xl sm:absolute sm:bottom-0 sm:left-4 sm:mt-0 sm:w-48 sm:rounded-b-none sm:border-b-0">
                <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-[#2a2c30]" />
                <div className="flex items-center justify-between text-[9px]">
                  <span className="font-mono font-bold text-white">
                    ₹1,00,000
                  </span>
                  <span className="h-2 w-2 rounded-full bg-[#5ef316]" />
                </div>
                <div className="mt-2 rounded-lg border border-[#1e2024] bg-[#0d0e10] p-1.5">
                  <svg viewBox="0 0 140 60" className="h-14 w-full" aria-hidden="true">
                    {PREVIEW_CANDLES.slice(0, 7).map((c) => (
                      <rect
                        key={`m-${c.x}`}
                        x={c.x - 10}
                        y={Math.max(4, c.yTop * 0.45)}
                        width="7"
                        height={Math.max(6, (c.yBot - c.yTop) * 0.55)}
                        rx="1"
                        fill={c.bull ? '#5ef316' : '#f43f5e'}
                      />
                    ))}
                  </svg>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1 text-[9px] font-bold">
                  <div className="rounded bg-[#5ef316] py-1 text-center text-[#08090a]">
                    Buy
                  </div>
                  <div className="rounded bg-rose-500 py-1 text-center text-white">
                    Sell
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Centered Prominent Parrot Green CTA */}
        <div className="flex justify-center">
          <MagneticAction>
            <Link
              href="/register"
              className="tf-btn-emerald inline-flex items-center gap-2 rounded-full px-8 py-3.5 text-sm shadow-xl"
            >
              Open Demo Account
              <ArrowRight className="h-4 w-4" />
            </Link>
          </MagneticAction>
        </div>
      </section>

      {/* SECTION 4 (Image 4): "How to open a free demo account in 3 steps" — Infinite Coverflow Loop */}
      <section className="mx-auto max-w-5xl space-y-10 pb-4">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            <span className="text-[#5ef316]">How to open</span> a free
            <br />
            demo account in 3 steps
          </h2>
        </div>

        {/* Desktop Infinite 3-Card Coverflow Carousel */}
        <div
          className="relative hidden h-[400px] overflow-hidden md:block"
          onMouseLeave={() => setHoveredStep(null)}
        >
          {/* Left & Right Soft Edge Vignettes */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-40 w-24 bg-gradient-to-r from-[#08090a] via-[#08090a]/60 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-40 w-24 bg-gradient-to-l from-[#08090a] via-[#08090a]/60 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-40 h-10 bg-gradient-to-t from-[#08090a] to-transparent"
          />

          {[0, 1, 2].map((idx) => {
            const pos = (idx - highlightedStep + 3) % 3;
            const isCenter = pos === 0;
            const isRight = pos === 1;

            const slotStyle = isCenter
              ? {
                  transform: 'translate3d(-50%, 6px, 0) rotate(0deg) scale(1)',
                  zIndex: 30,
                  opacity: 1,
                }
              : isRight
                ? {
                    transform: 'translate3d(62%, 34px, 0) rotate(6deg) scale(0.92)',
                    zIndex: 20,
                    opacity: 0.45,
                  }
                : {
                    transform: 'translate3d(-162%, 34px, 0) rotate(-6deg) scale(0.92)',
                    zIndex: 10,
                    opacity: 0.45,
                  };

            const href =
              idx === 0 ? '/register' : idx === 1 ? '/skill-hub' : '/order-types';

            return (
              <Link
                key={`cov-${idx}`}
                href={href}
                onMouseEnter={() => setHoveredStep(idx)}
                onFocus={() => setHoveredStep(idx)}
                onClick={(e) => {
                  if (!isCenter) {
                    e.preventDefault();
                    setActiveStep(idx);
                  }
                }}
                style={slotStyle}
                className={`absolute left-1/2 top-2 flex h-[372px] w-[310px] flex-col justify-between overflow-hidden rounded-3xl border px-7 pt-7 text-center transition-all duration-700 ease-in-out ${
                  isCenter
                    ? 'border-[#2f3237] bg-[#16171a] shadow-[0_24px_65px_rgba(0,0,0,0.9)] hover:border-[#5ef316]/60'
                    : 'border-[#1e2023] bg-[#121315] hover:opacity-75'
                }`}
              >
                {isCenter && (
                  <>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#5ef316]/10 to-transparent"
                    />
                    <div aria-hidden="true" className="tf-step-card-sheen" />
                  </>
                )}

                <div className="relative">
                  <div className="font-mono text-xs font-bold text-[#5ef316]">
                    0{idx + 1}
                  </div>
                  <h3
                    className={`mt-2.5 text-[22px] font-bold leading-snug transition-colors duration-500 ${
                      isCenter ? 'text-white' : 'text-slate-300'
                    }`}
                  >
                    {idx === 0
                      ? 'Create a free account on TradeForge'
                      : idx === 1
                        ? 'Switch to paper trading with ₹1,00,000 balance'
                        : 'Pick an asset or bot to start trading'}
                  </h3>
                </div>

                {/* Inner Phone Preview */}
                <div className="relative mx-auto mt-5 w-full max-w-[228px] rounded-t-2xl border border-b-0 border-[#2f3237] bg-[#08090a] p-4 text-left">
                  {idx === 0 && (
                    <>
                      <div className="flex items-center justify-between text-[10px] text-slate-400">
                        <span>9:41</span>
                        <TradeForgeMark size={14} />
                      </div>
                      <div className="mt-3 text-xs font-bold text-white">
                        Welcome to TradeForge
                      </div>
                      <div className="mt-2 space-y-2">
                        <div className="rounded-lg border border-[#26282b] bg-[#141517] px-2.5 py-1.5 text-[10px] text-slate-400">
                          trader@email.com
                        </div>
                        <div className="rounded-lg bg-[#5ef316] py-1.5 text-center text-[10px] font-bold text-[#08090a]">
                          Sign up free
                        </div>
                      </div>
                    </>
                  )}

                  {idx === 1 && (
                    <>
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-slate-400">Paper Wallet</span>
                        <span className="rounded bg-[#5ef316]/20 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#5ef316]">
                          ACTIVE
                        </span>
                      </div>
                      <div className="tabular-nums mt-2 text-base font-extrabold text-white">
                        ₹1,00,000.00
                      </div>
                      <div className="mt-3 flex gap-1.5 text-[9px] font-semibold">
                        <span className="rounded bg-[#181a1d] px-2 py-1 text-[#5ef316]">
                          BTCUSDT
                        </span>
                        <span className="rounded bg-[#181a1d] px-2 py-1 text-slate-300">
                          RELIANCE
                        </span>
                        <span className="rounded bg-[#181a1d] px-2 py-1 text-slate-300">
                          ETH
                        </span>
                      </div>
                    </>
                  )}

                  {idx === 2 && (
                    <>
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-bold text-white">BTCUSDT</span>
                        <span className="font-mono text-[#5ef316]">+2.84%</span>
                      </div>
                      <svg
                        viewBox="0 0 180 42"
                        className="my-2 h-10 w-full"
                        aria-hidden="true"
                      >
                        {PREVIEW_CANDLES.slice(0, 7).map((c) => (
                          <rect
                            key={`s3-${c.x}`}
                            x={c.x - 4}
                            y={Math.max(4, c.yTop * 0.3)}
                            width="8"
                            height={Math.max(6, (c.yBot - c.yTop) * 0.4)}
                            rx="1.5"
                            fill={c.bull ? '#5ef316' : '#f43f5e'}
                          />
                        ))}
                      </svg>
                      <div className="grid grid-cols-2 gap-1.5 text-[10px] font-bold">
                        <div className="rounded bg-[#5ef316] py-1 text-center text-[#08090a]">
                          BUY
                        </div>
                        <div className="rounded bg-rose-500 py-1 text-center text-white">
                          SELL
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </Link>
            );
          })}
        </div>

        {/* Subtle Loop Dots below Desktop Coverflow */}
        <div className="hidden items-center justify-center gap-2 md:flex">
          {[0, 1, 2].map((dot) => (
            <button
              key={`dot-${dot}`}
              type="button"
              aria-label={`Focus step ${dot + 1}`}
              onClick={() => setActiveStep(dot)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                highlightedStep === dot
                  ? 'w-7 bg-[#5ef316]'
                  : 'w-2 bg-[#2c2e33] hover:bg-slate-500'
              }`}
            />
          ))}
        </div>

        {/* Mobile Stacked Cards */}
        <div className="grid grid-cols-1 gap-5 md:hidden">
          {[
            {
              num: '01',
              title: 'Create a free account on TradeForge',
              href: '/register',
              sub: 'Sign up in seconds with Email or Google',
            },
            {
              num: '02',
              title: 'Switch to paper trading with ₹1,00,000 balance',
              href: '/skill-hub',
              sub: 'Instant virtual funds with zero deposit needed',
            },
            {
              num: '03',
              title: 'Pick an asset or bot to start trading',
              href: '/order-types',
              sub: 'Trade crypto & equities or run automated strategies',
            },
          ].map((card) => (
            <Link
              key={card.num}
              href={card.href}
              className="rounded-3xl border border-[#26282b] bg-[#141517] p-6 text-center shadow-lg transition hover:border-[#5ef316]/50"
            >
              <div className="font-mono text-xs font-bold text-[#5ef316]">
                {card.num}
              </div>
              <h3 className="mt-2 text-lg font-bold text-white">
                {card.title}
              </h3>
              <p className="mt-1 text-xs text-slate-400">{card.sub}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Frequently Asked Questions Section */}
      <section id="faq" className="mx-auto max-w-6xl scroll-mt-24 pt-4">
        <FaqAccordion />
      </section>
    </div>
  );
}
