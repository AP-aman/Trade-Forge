'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Activity, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function AuthForm({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const router = useRouter();
  const { isAuthenticated, loading, login, register } = useAuth();

  useEffect(() => {
    if (!loading && isAuthenticated) {
      router.replace('/');
    }
  }, [loading, isAuthenticated, router]);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (isRegister) {
        await register({ name: name.trim(), email: email.trim(), password });
      } else {
        await login({ email: email.trim(), password });
      }
      router.push('/');
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto my-10 max-w-md rounded-2xl border border-[#1f293d] bg-[#111622] p-6 shadow-xl">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
          <Activity className="h-5 w-5" />
        </div>
        <h1 className="text-xl font-bold text-white">
          {isRegister ? 'Create TradeForge Account' : 'Sign In to TradeForge'}
        </h1>
        <p className="mt-1 text-xs text-slate-400">
          {isRegister
            ? 'Start paper trading immediately with ₹1,00,000 virtual capital.'
            : 'Access your live paper portfolio, algo bots, and trade ledger.'}
        </p>

        <div className="mt-4 grid grid-cols-2 gap-1 rounded-lg bg-[#0b0e14] p-1 text-xs font-semibold">
          <Link
            href="/login"
            className={`rounded-md py-1.5 transition ${
              !isRegister
                ? 'bg-[#1a2234] text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Login
          </Link>
          <Link
            href="/register"
            className={`rounded-md py-1.5 transition ${
              isRegister
                ? 'bg-[#1a2234] text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Sign up
          </Link>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {isRegister && (
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Full Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Aman Puri"
              minLength={2}
              required
              className="w-full rounded-lg border border-[#253047] bg-[#0b0e14] px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
            />
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Email Address
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="trader@tradeforge.dev"
            required
            className="w-full rounded-lg border border-[#253047] bg-[#0b0e14] px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Password {isRegister && <span className="text-slate-500">(min 8 chars)</span>}
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            minLength={isRegister ? 8 : 1}
            required
            className="w-full rounded-lg border border-[#253047] bg-[#0b0e14] px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
          />
        </div>

        {error && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-emerald-500 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
        >
          {submitting
            ? 'Authenticating...'
            : isRegister
              ? 'Create Account & Claim ₹1,00,000'
              : 'Sign In'}
        </button>
      </form>

      <div className="mt-5 flex items-center justify-between border-t border-[#1f293d] pt-4 text-xs text-slate-400">
        <span className="inline-flex items-center gap-1 text-emerald-400">
          <ShieldCheck className="h-3.5 w-3.5" />
          HttpOnly Cookie Auth
        </span>
        {isRegister ? (
          <Link href="/login" className="font-medium text-emerald-400 hover:underline">
            Already have an account? Login
          </Link>
        ) : (
          <Link href="/register" className="font-medium text-emerald-400 hover:underline">
            New user? Register free
          </Link>
        )}
      </div>
    </div>
  );
}
