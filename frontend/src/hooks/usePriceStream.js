'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { marketApi } from '@/lib/api';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:5000/ws/prices';
const BASE_RETRY_MS = 1000;
const MAX_RETRY_MS = 15000;

export function usePriceStream() {
  const [pricesBySymbol, setPricesBySymbol] = useState({});
  const [status, setStatus] = useState('connecting');
  const [lastUpdatedAt, setLastUpdatedAt] = useState(null);
  const [reconnectAttempt, setReconnectAttempt] = useState(0);

  const wsRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const attemptRef = useRef(0);
  const unmountedRef = useRef(false);

  const mergeTicks = useCallback((ticks) => {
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
  }, []);

  const refreshSnapshot = useCallback(async () => {
    try {
      const data = await marketApi.getPrices();
      if (!unmountedRef.current && Array.isArray(data?.prices)) {
        mergeTicks(data.prices);
      }
    } catch {
      // Initial REST snapshot fallback; WebSocket reconnect keeps retrying cleanly
    }
  }, [mergeTicks]);

  const connectWs = useCallback(() => {
    if (unmountedRef.current) return;
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }

    setStatus(attemptRef.current > 0 ? 'reconnecting' : 'connecting');

    try {
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        if (unmountedRef.current) return;
        attemptRef.current = 0;
        setReconnectAttempt(0);
        setStatus('connected');
      };

      ws.onmessage = (event) => {
        if (unmountedRef.current) return;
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
        if (unmountedRef.current) return;
        const attempt = attemptRef.current;
        attemptRef.current = attempt + 1;
        setReconnectAttempt(attemptRef.current);
        setStatus(attempt >= 3 ? 'disconnected' : 'reconnecting');

        const jitter = Math.floor(Math.random() * 400);
        const delayMs = Math.min(
          MAX_RETRY_MS,
          BASE_RETRY_MS * Math.pow(2, attempt) + jitter
        );
        reconnectTimerRef.current = setTimeout(connectWs, delayMs);
      };

      ws.onerror = () => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.close();
        }
      };
    } catch {
      setStatus('disconnected');
      const delayMs = Math.min(
        MAX_RETRY_MS,
        BASE_RETRY_MS * Math.pow(2, attemptRef.current)
      );
      attemptRef.current += 1;
      setReconnectAttempt(attemptRef.current);
      reconnectTimerRef.current = setTimeout(connectWs, delayMs);
    }
  }, [mergeTicks]);

  useEffect(() => {
    unmountedRef.current = false;
    refreshSnapshot();
    connectWs();

    return () => {
      unmountedRef.current = true;
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [connectWs, refreshSnapshot]);

  const retryNow = useCallback(() => {
    attemptRef.current = 0;
    setReconnectAttempt(0);
    if (wsRef.current) {
      wsRef.current.close();
    } else {
      connectWs();
    }
  }, [connectWs]);

  return {
    pricesBySymbol,
    priceList: Object.values(pricesBySymbol),
    status,
    lastUpdatedAt,
    reconnectAttempt,
    retryNow,
  };
}
