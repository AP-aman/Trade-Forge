'use client';

import { useEffect, useRef } from 'react';
import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  createChart,
} from 'lightweight-charts';

const normalizeCandles = (candles = []) => {
  const byTime = new Map();
  for (const c of candles) {
    const t = Number(c.time);
    const open = Number(c.open);
    const high = Number(c.high);
    const low = Number(c.low);
    const close = Number(c.close);
    if (
      Number.isFinite(t) &&
      Number.isFinite(open) &&
      Number.isFinite(high) &&
      Number.isFinite(low) &&
      Number.isFinite(close)
    ) {
      byTime.set(t, { time: t, open, high, low, close });
    }
  }
  return Array.from(byTime.values()).sort((a, b) => a.time - b.time);
};

export default function TradingChart({ candles = [], livePrice = null }) {
  const containerRef = useRef(null);
  const chartRef = useRef(null);
  const seriesRef = useRef(null);
  const lastCandleRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const chart = createChart(container, {
      layout: {
        background: { type: ColorType.Solid, color: '#0b0f14' },
        textColor: '#94a3b8',
      },
      grid: {
        vertLines: { color: '#171f2b' },
        horzLines: { color: '#171f2b' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
      },
      rightPriceScale: {
        borderColor: '#222c3c',
      },
      timeScale: {
        borderColor: '#222c3c',
        timeVisible: true,
        secondsVisible: false,
      },
      width: container.clientWidth,
      height: 410,
    });

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#10b981',
      downColor: '#f43f5e',
      borderVisible: false,
      wickUpColor: '#10b981',
      wickDownColor: '#f43f5e',
    });

    chartRef.current = chart;
    seriesRef.current = candleSeries;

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
    const normalized = normalizeCandles(candles);
    seriesRef.current.setData(normalized);
    lastCandleRef.current =
      normalized.length > 0 ? normalized[normalized.length - 1] : null;
    chartRef.current?.timeScale().fitContent();
  }, [candles]);

  useEffect(() => {
    if (!seriesRef.current || !lastCandleRef.current || !livePrice) return;
    const numericPrice = Number(livePrice);
    if (!Number.isFinite(numericPrice)) return;

    const last = lastCandleRef.current;
    const updatedBar = {
      time: last.time,
      open: last.open,
      high: Math.max(last.high, numericPrice),
      low: Math.min(last.low, numericPrice),
      close: numericPrice,
    };
    lastCandleRef.current = updatedBar;
    seriesRef.current.update(updatedBar);
  }, [livePrice]);

  return (
    <div
      ref={containerRef}
      className="h-[410px] w-full overflow-hidden rounded-xl border border-[#222c3c] bg-[#0b0f14]"
    />
  );
}
