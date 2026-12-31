'use client';

import { useEffect, useId, useState } from 'react';
import Link from 'next/link';
import Decimal from 'decimal.js';
import { Lock, ShieldCheck, Zap } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { createIdempotencyKey, tradeApi } from '@/lib/api';
import { formatMoney, formatPrice } from '@/lib/format';
import ConfirmModal from '@/components/ConfirmModal';

const ORDER_TYPES = ['MARKET', 'LIMIT', 'STOP_LOSS', 'TAKE_PROFIT'];

export default function OrderTicket({
  symbol,
  liveTick,
  heldQuantity = '0',
  onTradeSuccess,
}) {
  const { isAuthenticated, wallet, updateWallet } = useAuth();
  const [side, setSide] = useState('BUY');
  const [orderType, setOrderType] = useState('MARKET');
  const [quantity, setQuantity] = useState('0.1');
  const [targetPrice, setTargetPrice] = useState('');
  const [requireConfirm, setRequireConfirm] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const uid = useId();
  const targetInputId = `${uid}-target-price`;
  const qtyInputId = `${uid}-order-qty`;

  const livePriceStr = liveTick?.price || '0';

  // Reset targetPrice cleanly whenever symbol changes so stale prices never carry over
  useEffect(() => {
    setTargetPrice(liveTick?.price || '');
    setFeedback(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbol]);

  // Seed empty targetPrice when live price hydrates or user toggles non-MARKET
  useEffect(() => {
    if (orderType !== 'MARKET' && liveTick?.price) {
      setTargetPrice((prev) => prev || liveTick.price);
    }
  }, [orderType, liveTick?.price]);

  // Non-intrusive BUY/SELL shortcut keys (Alt+B / Alt+S) when focus is not inside inputs
  useEffect(() => {
    const onKeyDown = (e) => {
      if (!e.altKey) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setSide('BUY');
      } else if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        setSide('SELL');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const effectivePriceStr =
    orderType === 'MARKET' ? livePriceStr : targetPrice || livePriceStr;

  let estimatedTotal = '0.00';
  try {
    if (quantity && effectivePriceStr) {
      const q = new Decimal(quantity);
      const p = new Decimal(effectivePriceStr);
      if (q.gt(0) && p.gt(0)) {
        estimatedTotal = q.mul(p).toFixed(2);
      }
    }
  } catch {
    estimatedTotal = '0.00';
  }

  const applyPercentageSize = (pct) => {
    setFeedback(null);
    try {
      const factor = new Decimal(pct).div(100);
      if (side === 'BUY') {
        const cash = new Decimal(String(wallet?.balance || '0'));
        const refPrice = new Decimal(effectivePriceStr || '0');
        if (cash.lte(0)) {
          setFeedback({
            type: 'error',
            message: 'No available paper balance left for a BUY order.',
          });
          return;
        }
        if (refPrice.lte(0)) {
          setFeedback({
            type: 'error',
            message: 'Waiting for spot price before calculating order size.',
          });
          return;
        }
        const maxQty = cash
          .mul(factor)
          .div(refPrice)
          .toDecimalPlaces(4, Decimal.ROUND_DOWN);
        if (maxQty.lte(0)) {
          setFeedback({
            type: 'error',
            message: `Available cash is too low for ${pct}% of ${symbol} at current price.`,
          });
          return;
        }
        setQuantity(maxQty.toFixed());
      } else {
        const held = new Decimal(String(heldQuantity || '0'));
        if (held.lte(0)) {
          setFeedback({
            type: 'error',
            message: `You don't hold any ${symbol} yet — buy or place a paper order first.`,
          });
          return;
        }
        const sellQty = held
          .mul(factor)
          .toDecimalPlaces(6, Decimal.ROUND_DOWN);
        if (sellQty.gt(0)) setQuantity(sellQty.toFixed());
      }
    } catch {
      setFeedback({
        type: 'error',
        message: 'Enter a valid numeric target price before sizing.',
      });
    }
  };

  const validateInputs = () => {
    try {
      const parsedQty = new Decimal(quantity.trim());
      if (!parsedQty.isFinite() || parsedQty.lte(0)) {
        setFeedback({ type: 'error', message: 'Quantity must be greater than 0.' });
        return false;
      }
    } catch {
      setFeedback({ type: 'error', message: 'Please enter a valid numeric quantity.' });
      return false;
    }

    if (orderType !== 'MARKET') {
      try {
        const parsedTarget = new Decimal(targetPrice.trim());
        if (!parsedTarget.isFinite() || parsedTarget.lte(0)) {
          setFeedback({
            type: 'error',
            message: 'Trigger / Target Price must be greater than 0.',
          });
          return false;
        }
      } catch {
        setFeedback({
          type: 'error',
          message: 'Please enter a valid numeric Trigger / Target Price.',
        });
        return false;
      }
    }
    return true;
  };

  const executeOrder = async () => {
    setSubmitting(true);
    try {
      const payload = {
        symbol,
        side,
        orderType,
        quantity: quantity.trim(),
        ...(orderType !== 'MARKET'
          ? { targetPrice: targetPrice.trim() }
          : {}),
      };

      const data = await tradeApi.placeTrade(payload, createIdempotencyKey());
      if (data?.wallet) {
        updateWallet(data.wallet);
      }

      setFeedback({
        type: 'success',
        message:
          data.order?.status === 'FILLED'
            ? `${side} ${quantity.trim()} ${symbol} filled @ ${formatPrice(data.order.filledPrice)}`
            : `${orderType} ${side} queued (${data.order?.status}) @ ${formatPrice(data.order?.targetPrice)}`,
      });

      if (onTradeSuccess) {
        onTradeSuccess(data);
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Trade execution failed',
      });
    } finally {
      setSubmitting(false);
      setConfirmOpen(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated || submitting) return;
    setFeedback(null);
    if (!validateInputs()) return;

    if (requireConfirm) {
      setConfirmOpen(true);
      return;
    }
    await executeOrder();
  };

  return (
    <section
      className={`tf-card flex flex-col p-4 transition-colors ${
        side === 'BUY'
          ? 'border-[#5ef316]/30'
          : 'border-rose-500/35'
      }`}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-white">Order Ticket</h2>
          <p className="text-[11px] text-slate-400">
            {symbol} · {liveTick ? `${formatPrice(liveTick.price)} ${liveTick.quoteCurrency}` : 'Loading...'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRequireConfirm((prev) => !prev)}
          aria-pressed={requireConfirm}
          title="Toggle pre-trade confirmation modal"
          className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold ring-1 transition ${
            requireConfirm
              ? 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/35'
              : 'bg-[#181a1d] text-slate-300 ring-[#2a2c30] hover:text-white'
          }`}
        >
          {requireConfirm ? (
            <>
              <ShieldCheck className="h-3 w-3" />
              Confirm ON
            </>
          ) : (
            <>
              <Zap className="h-3 w-3 text-[#5ef316]" />
              1-Click Mode
            </>
          )}
        </button>
      </div>

      {/* Side Selector */}
      <div className="mb-3 grid grid-cols-2 gap-1 rounded-xl border border-[#242629] bg-[#0a0b0c] p-1">
        <button
          type="button"
          onClick={() => {
            setSide('BUY');
            setFeedback(null);
          }}
          className={`rounded-lg py-2 text-xs font-bold tracking-wide transition ${
            side === 'BUY'
              ? 'bg-gradient-to-r from-[#52e30e] to-[#74ff33] text-[#08090a] shadow'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          BUY
        </button>
        <button
          type="button"
          onClick={() => {
            setSide('SELL');
            setFeedback(null);
          }}
          className={`rounded-lg py-2 text-xs font-bold tracking-wide transition ${
            side === 'SELL'
              ? 'bg-rose-500 text-white shadow'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          SELL
        </button>
      </div>

      {/* Order Type Pills */}
      <div className="mb-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {ORDER_TYPES.map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => {
              setOrderType(type);
              setFeedback(null);
            }}
            className={`rounded-lg border px-2 py-1.5 text-[10px] font-semibold transition ${
              orderType === type
                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                : 'border-[#26282b] bg-[#181a1d] text-slate-400 hover:text-slate-200'
            }`}
          >
            {type.replace('_', ' ')}
          </button>
        ))}
      </div>

      <form noValidate onSubmit={handleSubmit} className="space-y-3">
        {orderType !== 'MARKET' && (
          <div>
            <label
              htmlFor={targetInputId}
              className="mb-1 block text-[11px] font-medium text-slate-400"
            >
              Trigger / Target Price ({liveTick?.quoteCurrency || 'Spot'})
            </label>
            <input
              id={targetInputId}
              type="text"
              inputMode="decimal"
              value={targetPrice}
              onChange={(e) => setTargetPrice(e.target.value)}
              placeholder={livePriceStr}
              required
              className="tabular-nums w-full rounded-xl border border-[#2a2c30] bg-[#181a1d] px-3 py-2 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
        )}

        <div>
          <div className="mb-1 flex items-center justify-between text-[11px]">
            <label htmlFor={qtyInputId} className="font-medium text-slate-400">
              Quantity
            </label>
            <span className="tabular-nums text-slate-400">
              {side === 'BUY'
                ? `Avail: ${formatMoney(wallet?.balance || '0', wallet?.currency || 'INR')}`
                : `Held: ${heldQuantity} ${symbol}`}
            </span>
          </div>
          <input
            id={qtyInputId}
            type="text"
            inputMode="decimal"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            placeholder="0.1"
            required
            className="tabular-nums w-full rounded-xl border border-[#2a2c30] bg-[#181a1d] px-3 py-2 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
          />

          <div className="mt-2 grid grid-cols-3 gap-1.5">
            {[25, 50, 100].map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => applyPercentageSize(pct)}
                disabled={!isAuthenticated}
                className="rounded-lg border border-[#2a2c30] bg-[#181a1d] py-1 text-[11px] font-medium text-slate-300 transition hover:border-emerald-500/40 disabled:opacity-40"
              >
                {pct}%
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1 rounded-xl border border-[#242629] bg-[#0b0c0e] px-3 py-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Execution Mode</span>
            <span className="font-medium text-slate-200">
              {orderType === 'MARKET' ? 'Instant Market' : `Auto ${orderType}`}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Brokerage / Slippage</span>
            <span className="font-mono text-[11px] text-[#5ef316]">0.00% (Paper)</span>
          </div>
          <div className="flex items-center justify-between border-t border-[#1e2024] pt-1">
            <span className="text-slate-400">Paper Wallet Cost</span>
            <span className="tabular-nums font-semibold text-white">
              {formatMoney(estimatedTotal, wallet?.currency || 'INR')}
            </span>
          </div>
        </div>

        {feedback && (
          <div
            role="status"
            aria-live="polite"
            className={`rounded-xl border px-3 py-2 text-xs ${
              feedback.type === 'success'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
            }`}
          >
            {feedback.message}
          </div>
        )}

        {isAuthenticated ? (
          <button
            type="submit"
            disabled={submitting}
            className={`w-full rounded-xl py-2.5 text-sm font-semibold transition disabled:opacity-50 ${
              side === 'BUY'
                ? 'tf-btn-emerald'
                : 'bg-rose-500 text-white shadow-lg shadow-rose-500/20 hover:bg-rose-400'
            }`}
          >
            {submitting ? 'Placing Order...' : `${side} ${symbol}`}
          </button>
        ) : (
          <Link
            href="/login"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 py-2.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
          >
            <Lock className="h-3.5 w-3.5" />
            Login to Place Paper Trades
          </Link>
        )}
      </form>

      <ConfirmModal
        open={confirmOpen}
        title={`Confirm ${side} ${symbol}`}
        description={`Submit ${orderType.replace('_', ' ')} ${side} for ${quantity.trim()} ${symbol} @ ${formatPrice(effectivePriceStr)} (${formatMoney(estimatedTotal, wallet?.currency || 'INR')})?`}
        confirmLabel={`Execute ${side}`}
        variant={side === 'BUY' ? 'warning' : 'danger'}
        busy={submitting}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={executeOrder}
      />
    </section>
  );
}
