'use client';

import { useEffect, useMemo, useRef } from 'react';
import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  createChart,
} from 'lightweight-charts';
import { AlertCircle, RefreshCw } from 'lucide-react';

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

export default function TradingChart({
  candles = [],
  livePrice = null,
  openOrders = [],
  loading = false,
  error = null,
  onRetry,
}) {
  const containerRef = useRef(null);
  const chartRef = useRef(null);
  const seriesRef = useRef(null);
  const lastCandleRef = useRef(null);
  const priceLinesRef = useRef([]);

  const normalized = useMemo(() => normalizeCandles(candles), [candles]);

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
      crosshair: {
        mode: CrosshairMode.Normal,
      },
      rightPriceScale: {
        borderColor: '#26282b',
      },
      timeScale: {
        borderColor: '#26282b',
        timeVisible: true,
        secondsVisible: false,
      },
      width: container.clientWidth,
      height: 410,
    });

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#5ef316',
      downColor: '#f43f5e',
      borderVisible: false,
      wickUpColor: '#5ef316',
      wickDownColor: '#f43f5e',
    });

    chartRef.current = chart;
    seriesRef.current = candleSeries;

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
    lastCandleRef.current =
      normalized.length > 0 ? normalized[normalized.length - 1] : null;
    chartRef.current?.timeScale().fitContent();
  }, [normalized]);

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

  // Pin active open limit/SL/TP orders directly onto the live candlestick chart
  useEffect(() => {
    const series = seriesRef.current;
    if (!series) return;

    for (const line of priceLinesRef.current) {
      try {
        series.removePriceLine(line);
      } catch {
        // Ignore stale price line cleanup
      }
    }
    priceLinesRef.current = [];

    for (const order of openOrders) {
      const price = Number(order.targetPrice);
      if (!Number.isFinite(price) || price <= 0) continue;

      const color =
        order.orderType === 'STOP_LOSS'
          ? '#f43f5e'
          : order.side === 'BUY'
            ? '#5ef316'
            : '#38bdf8';

      const line = series.createPriceLine({
        price,
        color,
        lineWidth: 1,
        lineStyle: 2,
        axisLabelVisible: true,
        title: `${order.side} ${order.orderType.replace('_', ' ')} (${order.quantity})`,
      });
      priceLinesRef.current.push(line);
    }
  }, [openOrders]);

  return (
    <div className="relative h-[410px] w-full overflow-hidden rounded-xl border border-[#26282b] bg-[#0b0c0d]">
      <div ref={containerRef} className="h-full w-full" />

      {loading && normalized.length === 0 && (
        <div
          role="status"
          aria-live="polite"
          className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#0b0c0d]/85 text-xs text-slate-300 backdrop-blur-sm"
        >
          <RefreshCw className="h-5 w-5 animate-spin text-[#5ef316]" />
          <span>Loading historical candlesticks...</span>
        </div>
      )}

      {!loading && error && (
        <div
          role="alert"
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#0b0c0d]/90 px-4 text-center text-xs"
        >
          <AlertCircle className="h-6 w-6 text-rose-400" />
          <p className="max-w-xs text-slate-300">{error}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="rounded-lg border border-[#5ef316]/50 bg-[#5ef316]/10 px-3.5 py-1.5 font-semibold text-[#5ef316] transition hover:bg-[#5ef316]/20"
            >
              Retry Chart Load
            </button>
          )}
        </div>
      )}

      {!loading && !error && normalized.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-400">
          No candle data available for this interval yet.
        </div>
      )}
    </div>
  );
}
