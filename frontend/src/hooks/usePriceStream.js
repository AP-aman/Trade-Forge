'use client';

import { useEffect, useRef, useState } from 'react';
import { marketApi } from '@/lib/api';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:5000/ws/prices';

export function usePriceStream() {
  const [pricesBySymbol, setPricesBySymbol] = useState({});
  const [status, setStatus] = useState('connecting');
  const [lastUpdatedAt, setLastUpdatedAt] = useState(null);
  const wsRef = useRef(null);
  const reconnectTimerRef = useRef(null);

  useEffect(() => {
    let unmounted = false;

    const mergeTicks = (ticks) => {
      if (!Array.isArray(ticks) || ticks.length === 0) return;
      setPricesBySymbol((prev) => {
        const next = { ...prev };
        for (const tick of ticks) {
          if (tick?.symbol) {
            next[tick.symbol] = tick;
          }
        }
        return next;
      });
      setLastUpdatedAt(new Date().toISOString());
    };

    const loadInitialRestPrices = async () => {
      try {
        const data = await marketApi.getPrices();
        if (!unmounted && Array.isArray(data?.prices)) {
          mergeTicks(data.prices);
        }
      } catch {
        // WebSocket snapshot or retry will hydrate prices when backend is reachable
      }
    };

    const connectWs = () => {
      if (unmounted) return;
      setStatus('connecting');

      try {
        const ws = new WebSocket(WS_URL);
        wsRef.current = ws;

        ws.onopen = () => {
          if (unmounted) return;
          setStatus('connected');
        };

        ws.onmessage = (event) => {
          if (unmounted) return;
          try {
            const msg = JSON.parse(event.data);
            if (msg?.type === 'snapshot' && Array.isArray(msg.data)) {
              mergeTicks(msg.data);
            } else if (msg?.type === 'tick' && msg.data?.symbol) {
              mergeTicks([msg.data]);
            }
          } catch {
            // Ignore malformed socket frames
          }
        };

        ws.onclose = () => {
          if (unmounted) return;
          setStatus('reconnecting');
          reconnectTimerRef.current = setTimeout(connectWs, 3000);
        };

        ws.onerror = () => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.close();
          }
        };
      } catch {
        setStatus('disconnected');
        reconnectTimerRef.current = setTimeout(connectWs, 3000);
      }
    };

    loadInitialRestPrices();
    connectWs();

    return () => {
      unmounted = true;
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  return {
    pricesBySymbol,
    priceList: Object.values(pricesBySymbol),
    status,
    lastUpdatedAt,
  };
}
