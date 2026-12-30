'use client';

import { useEffect, useRef } from 'react';
import { AreaSeries, ColorType, createChart } from 'lightweight-charts';

const normalizePoints = (points = []) => {
  const byTime = new Map();
  for (const pt of points) {
    const unixSec = Math.floor(new Date(pt.timestamp).getTime() / 1000);
    const val = Number(pt.equity);
    if (Number.isFinite(unixSec) && Number.isFinite(val)) {
      byTime.set(unixSec, { time: unixSec, value: val });
    }
  }
  return Array.from(byTime.values()).sort((a, b) => a.time - b.time);
};

export default function EquityCurveChart({ equityCurve = [] }) {
  const containerRef = useRef(null);
  const chartRef = useRef(null);
  const seriesRef = useRef(null);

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

    const handleResize = () => {
      if (containerRef.current && chartRef.current) {
        chartRef.current.applyOptions({
          width: containerRef.current.clientWidth,
        });
      }
    };

    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!seriesRef.current) return;
    const data = normalizePoints(equityCurve);
    seriesRef.current.setData(data);
    chartRef.current?.timeScale().fitContent();
  }, [equityCurve]);

  return (
    <div
      ref={containerRef}
      className="h-[260px] w-full overflow-hidden rounded-xl border border-[#26282b] bg-[#0b0c0d]"
    />
  );
}
