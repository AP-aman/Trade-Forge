'use client';

import { useEffect, useMemo, useRef } from 'react';
import { AreaSeries, ColorType, createChart } from 'lightweight-charts';

const normalizePoints = (points = []) => {
  const valid = [];
  for (const pt of points) {
    const unixSec = Math.floor(new Date(pt.timestamp).getTime() / 1000);
    const val = Number(pt.equity);
    if (Number.isFinite(unixSec) && Number.isFinite(val)) {
      valid.push({ time: unixSec, value: val });
    }
  }
  valid.sort((a, b) => a.time - b.time);

  // Preserve chronological points cleanly without dropping identical-second ticks
  const deduped = [];
  for (const item of valid) {
    const prev = deduped[deduped.length - 1];
    if (prev && item.time <= prev.time) {
      deduped.push({ time: prev.time + 1, value: item.value });
    } else {
      deduped.push(item);
    }
  }
  return deduped;
};

export default function EquityCurveChart({
  equityCurve = [],
  baselineEquity = 100000,
}) {
  const containerRef = useRef(null);
  const chartRef = useRef(null);
  const seriesRef = useRef(null);
  const baselineRef = useRef(null);

  const normalized = useMemo(() => normalizePoints(equityCurve), [equityCurve]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const chart = createChart(container, {
      layout: {
        background: { type: ColorType.Solid, color: '#0b0c0d' },
        textColor: '#9ca3af',
      },
      grid: {
        vertLines: { color: '#1a1c1f' },
        horzLines: { color: '#1a1c1f' },
      },
      rightPriceScale: { borderColor: '#26282b' },
      timeScale: { borderColor: '#26282b', timeVisible: true },
      width: container.clientWidth,
      height: 260,
    });

    const areaSeries = chart.addSeries(AreaSeries, {
      lineColor: '#5ef316',
      topColor: 'rgba(94, 243, 22, 0.32)',
      bottomColor: 'rgba(94, 243, 22, 0.02)',
      lineWidth: 2,
    });

    chartRef.current = chart;
    seriesRef.current = areaSeries;

    const baselineNum = Number(baselineEquity);
    if (Number.isFinite(baselineNum) && baselineNum > 0) {
      baselineRef.current = areaSeries.createPriceLine({
        price: baselineNum,
        color: '#475569',
        lineWidth: 1,
        lineStyle: 2,
        axisLabelVisible: true,
        title: 'Base ₹1L',
      });
    }

    const resizeChart = () => {
      if (containerRef.current && chartRef.current) {
        chartRef.current.applyOptions({
          width: containerRef.current.clientWidth,
        });
      }
    };

    let observer = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(resizeChart);
      observer.observe(container);
    }
    window.addEventListener('resize', resizeChart);

    return () => {
      if (observer) observer.disconnect();
      window.removeEventListener('resize', resizeChart);
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!seriesRef.current) return;
    seriesRef.current.setData(normalized);
    chartRef.current?.timeScale().fitContent();
  }, [normalized]);

  return (
    <div className="relative h-[260px] w-full overflow-hidden rounded-xl border border-[#26282b] bg-[#0b0c0d]">
      <div ref={containerRef} className="h-full w-full" />
      {normalized.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-400">
          No equity curve points recorded for this backtest.
        </div>
      )}
    </div>
  );
}
