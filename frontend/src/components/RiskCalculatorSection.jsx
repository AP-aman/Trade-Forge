'use client';

import { useState } from 'react';
import Link from 'next/link';
import Decimal from 'decimal.js';
import { ArrowRight, Calculator, ShieldCheck, Sliders } from 'lucide-react';
import { usePriceStream } from '@/hooks/usePriceStream';
import { formatMoney, formatPrice } from '@/lib/format';
import { MagneticAction, SpotlightCard } from '@/components/SpotlightCard';
import { AnimatedChartIcon } from '@/components/AnimatedIcons';

const ASSETS = [
  { symbol: 'BTCUSDT', label: 'BTC / USDT', quoteCurrency: 'USDT', fallbackPrice: '49642.50', qtyPrecision: 4 },
  { symbol: 'ETHUSDT', label: 'ETH / USDT', quoteCurrency: 'USDT', fallbackPrice: '2840.20', qtyPrecision: 4 },
  { symbol: 'RELIANCE', label: 'RELIANCE (NSE)', quoteCurrency: 'INR', fallbackPrice: '2984.50', qtyPrecision: 2 },
  { symbol: 'TCS', label: 'TCS (NSE)', quoteCurrency: 'INR', fallbackPrice: '4120.75', qtyPrecision: 2 },
];

const REWARD_RATIOS = [1.5, 2, 3, 4];

export default function RiskCalculatorSection() {
  const { pricesBySymbol } = usePriceStream();
  const [selectedSymbol, setSelectedSymbol] = useState('BTCUSDT');
  const [capital, setCapital] = useState(50000);
  const [riskPercent, setRiskPercent] = useState(2);
  const [rewardMultiple, setRewardMultiple] = useState(2);

  const assetMeta = ASSETS.find((a) => a.symbol === selectedSymbol) || ASSETS[0];
  const rawPrice = pricesBySymbol?.[selectedSymbol]?.price || assetMeta.fallbackPrice;

  const capitalDec = new Decimal(capital);
  const priceDec = new Decimal(rawPrice);
  const riskPctDec = new Decimal(riskPercent).div(100);
  const rewardMultDec = new Decimal(rewardMultiple);

  const maxRiskAmount = capitalDec.mul(riskPctDec);
  const targetProfitAmount = maxRiskAmount.mul(rewardMultDec);
  const projectedBalance = capitalDec.plus(targetProfitAmount);
  const quantity = priceDec.gt(0)
    ? capitalDec.div(priceDec).toFixed(assetMeta.qtyPrecision)
    : '0';
  const breakevenWinRate = new Decimal(100)
    .div(rewardMultDec.plus(1))
    .toFixed(1);

  const riskShare = new Decimal(100).div(rewardMultDec.plus(1)).toNumber();
  const rewardShare = 100 - riskShare;

  return (
    <section className="mx-auto max-w-5xl">
      <SpotlightCard className="rounded-3xl border border-[#26282b] bg-[#121315]/95 p-6 shadow-2xl sm:p-9">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Left Controls */}
          <div className="space-y-5 lg:col-span-6">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#5ef316]/35 bg-[#5ef316]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#5ef316]">
                <Sliders className="h-3.5 w-3.5" />
                Interactive Position &amp; Risk Lab
              </span>
              <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Plan risk before you trade
              </h2>
              <p className="text-xs leading-relaxed text-slate-400">
                Slide capital and stop-loss percentage to see exact paper units,
                max drawdown exposure, and target profit at live market rates.
              </p>
            </div>

            {/* Asset Selector Chips */}
            <div className="flex flex-wrap gap-2">
              {ASSETS.map((a) => {
                const active = selectedSymbol === a.symbol;
                return (
                  <button
                    key={a.symbol}
                    type="button"
                    onClick={() => setSelectedSymbol(a.symbol)}
                    className={`rounded-xl border px-3 py-1.5 font-mono text-xs font-semibold transition ${
                      active
                        ? 'border-[#5ef316] bg-[#1b2217] text-[#5ef316]'
                        : 'border-[#2a2c30] bg-[#16181b] text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {a.label}
                  </button>
                );
              })}
            </div>

            {/* Capital Slider */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-300">Paper Allocation</span>
                <span className="tabular-nums font-mono font-bold text-white">
                  {formatMoney(capital)}
                </span>
              </div>
              <input
                type="range"
                min={10000}
                max={100000}
                step={5000}
                value={capital}
                onChange={(e) => setCapital(Number(e.target.value))}
                aria-label="Paper capital allocation"
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#23262a] accent-[#5ef316]"
              />
              <div className="flex justify-between font-mono text-[10px] text-slate-500">
                <span>₹10,000</span>
                <span>₹50,000</span>
                <span>₹1,00,000</span>
              </div>
            </div>

            {/* Stop-Loss Risk Slider */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-300">Stop-Loss Risk</span>
                <span className="tabular-nums font-mono font-bold text-rose-400">
                  {riskPercent.toFixed(1)}%
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={5}
                step={0.5}
                value={riskPercent}
                onChange={(e) => setRiskPercent(Number(e.target.value))}
                aria-label="Stop-loss risk percentage"
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#23262a] accent-[#5ef316]"
              />
              <div className="flex justify-between font-mono text-[10px] text-slate-500">
                <span>0.5% (Tight)</span>
                <span>2.5% (Balanced)</span>
                <span>5.0% (Wide)</span>
              </div>
            </div>

            {/* Reward-to-Risk Ratio Selector */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-300">Take-Profit Ratio</span>
                <span className="font-mono font-bold text-[#5ef316]">
                  1:{rewardMultiple} R:R
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {REWARD_RATIOS.map((ratio) => {
                  const active = rewardMultiple === ratio;
                  return (
                    <button
                      key={ratio}
                      type="button"
                      onClick={() => setRewardMultiple(ratio)}
                      className={`rounded-xl border py-2 font-mono text-xs font-bold transition ${
                        active
                          ? 'border-[#5ef316] bg-[#5ef316] text-[#08090a]'
                          : 'border-[#2a2c30] bg-[#16181b] text-slate-300 hover:border-[#5ef316]/50'
                      }`}
                    >
                      1:{ratio}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Live Output Panel */}
          <div className="space-y-4 rounded-2xl border border-[#26282b] bg-[#0b0c0e] p-5 sm:p-6 lg:col-span-6">
            <div className="flex items-center justify-between border-b border-[#202226] pb-3 text-xs">
              <div className="flex items-center gap-2 font-semibold text-white">
                <Calculator className="h-4 w-4 text-[#5ef316]" />
                <span>{selectedSymbol} Live Estimate</span>
              </div>
              <span className="tabular-nums rounded-md bg-[#16181b] px-2 py-0.5 font-mono text-[11px] text-[#5ef316]">
                Spot: {formatPrice(rawPrice)} {pricesBySymbol?.[selectedSymbol]?.quoteCurrency || assetMeta.quoteCurrency}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#202226] bg-[#121315] p-3.5">
                <div className="text-[11px] text-slate-400">Est. Paper Qty</div>
                <div className="tabular-nums mt-1 font-mono text-lg font-extrabold text-white">
                  {quantity}
                </div>
                <div className="text-[10px] text-slate-500">
                  {selectedSymbol} (1:1 paper pool)
                </div>
              </div>

              <div className="rounded-xl border border-rose-500/25 bg-rose-500/[0.06] p-3.5">
                <div className="text-[11px] text-rose-300">Max Stop-Loss Risk</div>
                <div className="tabular-nums mt-1 font-mono text-lg font-extrabold text-rose-400">
                  -{formatMoney(maxRiskAmount.toFixed(2))}
                </div>
                <div className="text-[10px] text-rose-300/70">Protected capital limit</div>
              </div>

              <div className="rounded-xl border border-[#5ef316]/30 bg-[#5ef316]/[0.08] p-3.5">
                <div className="text-[11px] text-[#8bff4d]">Target Take-Profit</div>
                <div className="tabular-nums mt-1 font-mono text-lg font-extrabold text-[#5ef316]">
                  +{formatMoney(targetProfitAmount.toFixed(2))}
                </div>
                <div className="text-[10px] text-[#8bff4d]/80">
                  Ends at {formatMoney(projectedBalance.toFixed(2))}
                </div>
              </div>

              <div className="rounded-xl border border-[#202226] bg-[#121315] p-3.5">
                <div className="text-[11px] text-slate-400">Breakeven Win Rate</div>
                <div className="tabular-nums mt-1 font-mono text-lg font-extrabold text-sky-400">
                  {breakevenWinRate}%
                </div>
                <div className="text-[10px] text-slate-500">Min wins to profit</div>
              </div>
            </div>

            {/* Animated Risk vs Reward Visual Payoff Bar */}
            <div className="space-y-2 pt-1">
              <div className="flex justify-between font-mono text-[10px]">
                <span className="text-rose-400">Risk ({riskShare.toFixed(0)}%)</span>
                <span className="text-[#5ef316]">Reward ({rewardShare.toFixed(0)}%)</span>
              </div>
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#1a1c1f]">
                <div
                  className="bg-rose-500 transition-all duration-300"
                  style={{ width: `${riskShare}%` }}
                />
                <div
                  className="bg-gradient-to-r from-[#36b505] to-[#5ef316] transition-all duration-300"
                  style={{ width: `${rewardShare}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                <ShieldCheck className="h-3.5 w-3.5 text-[#5ef316]" />
                <span>Decimal128 exact calculation</span>
              </div>

              <MagneticAction>
                <Link
                  href="/register"
                  className="tf-btn-emerald inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs"
                >
                  <AnimatedChartIcon className="h-3.5 w-3.5" />
                  <span>Test in Terminal</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </MagneticAction>
            </div>
          </div>
        </div>
      </SpotlightCard>
    </section>
  );
}
