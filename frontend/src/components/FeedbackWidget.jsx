'use client';

import { useCallback, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  CheckCircle2,
  MessageSquarePlus,
  Send,
  Star,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { feedbackApi } from '@/lib/api';

const FEEDBACK_CATEGORIES = [
  { id: 'UI_UX', label: 'UI / UX' },
  { id: 'BUG', label: 'Bug Report' },
  { id: 'FEATURE', label: 'Feature Idea' },
  { id: 'ALGO_ENGINE', label: 'Algo Engine' },
  { id: 'OTHER', label: 'Other' },
];

const RATING_LABELS = {
  1: 'Needs Work',
  2: 'Fair',
  3: 'Good',
  4: 'Great',
  5: 'Love It!',
};

export const OPEN_FEEDBACK_EVENT = 'tradeforge:open-feedback';

export function triggerFeedbackModal() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OPEN_FEEDBACK_EVENT));
  }
}

export default function FeedbackWidget() {
  const pathname = usePathname() || '/';
  const { user } = useAuth();

  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState('UI_UX');
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [submittedRecord, setSubmittedRecord] = useState(null);

  const resetForm = useCallback(() => {
    setCategory('UI_UX');
    setRating(5);
    setHoverRating(0);
    setName('');
    setEmail('');
    setMessage('');
    setError(null);
    setSubmittedRecord(null);
  }, []);

  const closeModal = useCallback(() => {
    setOpen(false);
  }, []);

  useEffect(() => {
    const handleOpenEvent = () => {
      setError(null);
      setOpen(true);
    };
    window.addEventListener(OPEN_FEEDBACK_EVENT, handleOpenEvent);
    return () => window.removeEventListener(OPEN_FEEDBACK_EVENT, handleOpenEvent);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, closeModal]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (message.trim().length < 5) {
      setError('Please write at least 5 characters so we can act on your feedback.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        category,
        rating,
        message: message.trim(),
        pagePath: pathname,
        ...(user ? {} : { name: name.trim(), email: email.trim() }),
      };

      const data = await feedbackApi.submit(payload);
      setSubmittedRecord(data.feedback);
    } catch (err) {
      setError(err.message || 'Unable to submit feedback right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const activeStar = hoverRating || rating;

  return (
    <>
      {/* Persistent Global Floating Feedback Pill */}
      <button
        type="button"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
        aria-label="Send website feedback"
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full border border-[#5ef316]/45 bg-[#121315]/95 px-4 py-2.5 text-xs font-bold text-white shadow-[0_12px_32px_rgba(0,0,0,0.65),0_0_24px_rgba(94,243,22,0.18)] backdrop-blur-md transition hover:-translate-y-0.5 hover:border-[#5ef316] hover:bg-[#17191c] hover:text-[#5ef316]"
      >
        <MessageSquarePlus className="h-4 w-4 text-[#5ef316]" />
        <span>Feedback</span>
      </button>

      {/* Interactive Feedback Modal */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="tf-feedback-title"
          onClick={closeModal}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-[#26282b] bg-[#121315] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.85)] sm:p-7"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[#222427] pb-4">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-[#5ef316]/30 bg-[#5ef316]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#5ef316]">
                  <span>Product Feedback</span>
                  <span className="text-[#5ef316]/50">•</span>
                  <span>{pathname}</span>
                </div>
                <h2
                  id="tf-feedback-title"
                  className="mt-2 text-xl font-extrabold tracking-tight text-white"
                >
                  Help improve <span className="text-[#5ef316]">TradeForge</span>
                </h2>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close feedback modal"
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#2a2c30] bg-[#08090a] text-slate-400 transition hover:border-[#5ef316]/50 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {submittedRecord ? (
              <div className="py-6 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#5ef316]/40 bg-[#5ef316]/15 text-[#5ef316]">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-white">
                  Feedback Saved!
                </h3>
                <p className="mt-1.5 text-sm text-slate-400">
                  Thank you{submittedRecord.name ? `, ${submittedRecord.name}` : ''}. Your{' '}
                  <span className="font-semibold text-[#5ef316]">
                    {submittedRecord.rating}/5
                  </span>{' '}
                  note has been recorded for the TradeForge team.
                </p>
                <div className="mt-6 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="rounded-full border border-[#2a2c30] bg-[#08090a] px-4 py-2 text-xs font-semibold text-white transition hover:border-[#5ef316]/50"
                  >
                    Send Another
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetForm();
                      closeModal();
                    }}
                    className="tf-btn-emerald rounded-full px-5 py-2 text-xs font-bold"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                {/* Interactive 1-5 Star Rating */}
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                      Experience Rating
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#5ef316]">
                      {activeStar}/5 · {RATING_LABELS[activeStar]}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => {
                      const active = star <= activeStar;
                      return (
                        <button
                          key={star}
                          type="button"
                          onMouseEnter={() => setHoverRating(star)}
                          onMouseLeave={() => setHoverRating(0)}
                          onClick={() => setRating(star)}
                          aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                          className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border transition ${
                            active
                              ? 'border-[#5ef316]/60 bg-[#5ef316]/15 text-[#5ef316]'
                              : 'border-[#26282b] bg-[#08090a] text-slate-500 hover:border-slate-500'
                          }`}
                        >
                          <Star
                            className={`h-4 w-4 ${active ? 'fill-[#5ef316]' : ''}`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Category Selector */}
                <div>
                  <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                    Topic
                  </span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {FEEDBACK_CATEGORIES.map((cat) => {
                      const selected = category === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setCategory(cat.id)}
                          className={`rounded-full border px-3 py-1 font-mono text-xs font-semibold transition ${
                            selected
                              ? 'border-[#5ef316] bg-[#5ef316] text-[#08090a]'
                              : 'border-[#26282b] bg-[#08090a] text-slate-300 hover:border-[#5ef316]/45 hover:text-white'
                          }`}
                        >
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Identity Badge or Guest Optional Fields */}
                {user ? (
                  <div className="rounded-xl border border-[#26282b] bg-[#08090a]/90 px-3.5 py-2 text-xs text-slate-300">
                    Submitting as{' '}
                    <span className="font-semibold text-white">{user.name}</span>{' '}
                    <span className="text-slate-400">({user.email})</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      maxLength={80}
                      placeholder="Your name (optional)"
                      aria-label="Your name"
                      className="rounded-xl border border-[#26282b] bg-[#08090a] px-3.5 py-2 text-xs text-white placeholder-slate-500 outline-none transition focus:border-[#5ef316]/70"
                    />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      maxLength={120}
                      placeholder="Email for reply (optional)"
                      aria-label="Email for reply"
                      className="rounded-xl border border-[#26282b] bg-[#08090a] px-3.5 py-2 text-xs text-white placeholder-slate-500 outline-none transition focus:border-[#5ef316]/70"
                    />
                  </div>
                )}

                {/* Feedback Message */}
                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="tf-feedback-message"
                      className="font-mono text-[11px] uppercase tracking-wider text-slate-400"
                    >
                      Your Feedback
                    </label>
                    <span className="font-mono text-[11px] text-slate-500">
                      {message.length}/1000
                    </span>
                  </div>
                  <textarea
                    id="tf-feedback-message"
                    required
                    minLength={5}
                    maxLength={1000}
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="UI suggestion, bug detail, or feature idea you want in TradeForge..."
                    className="mt-2 w-full resize-none rounded-2xl border border-[#26282b] bg-[#08090a] p-3.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-[#5ef316]/70"
                  />
                </div>

                {error && (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-300">
                    {error}
                  </div>
                )}

                <div className="flex items-center justify-end gap-3 pt-1">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="rounded-full border border-[#26282b] bg-[#08090a] px-4 py-2 text-xs font-semibold text-slate-300 transition hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="tf-btn-emerald inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{submitting ? 'Sending...' : 'Submit Feedback'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
