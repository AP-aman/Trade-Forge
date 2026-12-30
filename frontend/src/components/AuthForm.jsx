'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const OAUTH_ERROR_MESSAGES = {
  not_configured:
    'Google Sign-In is not configured yet (add GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET in backend/.env).',
  cancelled: 'Google Sign-In was cancelled.',
  invalid_state: 'Session verification expired. Please try Google Sign-In again.',
  auth_failed: 'Could not complete Google Sign-In. Please try again.',
};

const GoogleIcon = () => (
  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
    />
  </svg>
);

export default function AuthForm({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const router = useRouter();
  const { isAuthenticated, loading, login, register } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [touched, setTouched] = useState({
    name: false,
    email: false,
    password: false,
  });
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && isAuthenticated) {
      router.replace('/');
    }
  }, [loading, isAuthenticated, router]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const oauthErr = params.get('oauthError');
    if (oauthErr) {
      setServerError(
        OAUTH_ERROR_MESSAGES[oauthErr] || 'Authentication error occurred.'
      );
    }
  }, []);

  const validateField = (field, value) => {
    if (field === 'name' && isRegister) {
      if (!value.trim() || value.trim().length < 2) {
        return 'Please enter your full name (min 2 characters)';
      }
      return '';
    }
    if (field === 'email') {
      if (!value.trim() || !EMAIL_REGEX.test(value.trim())) {
        return 'Please enter valid email address';
      }
      return '';
    }
    if (field === 'password') {
      if (!value) {
        return 'Please enter your password';
      }
      if (isRegister && value.length < 8) {
        return 'Password must be at least 8 characters';
      }
      return '';
    }
    return '';
  };

  const errors = {
    name:
      isRegister && (touched.name || submitted)
        ? validateField('name', name)
        : '',
    email: touched.email || submitted ? validateField('email', email) : '',
    password:
      touched.password || submitted ? validateField('password', password) : '',
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    setServerError(null);

    const nameErr = isRegister ? validateField('name', name) : '';
    const emailErr = validateField('email', email);
    const passErr = validateField('password', password);

    if (nameErr || emailErr || passErr) {
      return;
    }

    setSubmitting(true);
    try {
      if (isRegister) {
        await register({ name: name.trim(), email: email.trim(), password });
      } else {
        await login({ email: email.trim(), password });
      }
      router.push('/');
    } catch (err) {
      setServerError(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = () => {
    setServerError(null);
    window.location.href = `${API_BASE}/auth/google`;
  };

  const inputClass = (hasErr) =>
    `w-full rounded-xl border bg-[#0b0e14] py-2.5 pl-10 text-sm text-white placeholder-slate-500 outline-none transition ${
      hasErr
        ? 'border-[#ef5350] focus:border-[#ef5350] focus:ring-2 focus:ring-[#ef5350]/20'
        : 'border-[#253047] focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20'
    }`;

  return (
    <div className="relative mx-auto my-12 max-w-[420px]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-1 rounded-3xl bg-gradient-to-b from-emerald-500/20 via-sky-500/5 to-transparent blur-xl"
      />

      <div className="relative overflow-hidden rounded-2xl border border-[#222d42] bg-[#111622]/95 p-7 shadow-2xl backdrop-blur">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-400/70 to-transparent"
        />

        <div className="mb-6 text-center">
          <div className="mx-auto mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400/20 to-emerald-600/10 text-emerald-400 ring-1 ring-emerald-400/30 shadow-lg shadow-emerald-950/50">
            <Activity className="h-5 w-5" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            {isRegister ? 'Create your account' : 'Welcome back'}
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            {isRegister
              ? 'Start trading with ₹1,00,000 virtual capital'
              : 'Sign in to open your TradeForge terminal'}
          </p>

          <div className="mt-5 grid grid-cols-2 gap-1 rounded-xl border border-[#1d2638] bg-[#0b0e14] p-1 text-xs font-semibold">
            <Link
              href="/login"
              className={`rounded-lg py-2 transition ${
                !isRegister
                  ? 'bg-[#1a2335] text-white shadow-sm ring-1 ring-[#2b3954]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Login
            </Link>
            <Link
              href="/register"
              className={`rounded-lg py-2 transition ${
                isRegister
                  ? 'bg-[#1a2335] text-white shadow-sm ring-1 ring-[#2b3954]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Sign up
            </Link>
          </div>
        </div>

        {/* Google OAuth Button */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#2a364f] bg-[#161d2d] py-2.5 text-sm font-semibold text-white transition hover:border-slate-500 hover:bg-[#1b2438]"
        >
          <GoogleIcon />
          <span>Continue with Google</span>
        </button>

        <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-wider text-slate-500">
          <div className="h-px flex-1 bg-[#1f293d]" />
          <span>OR</span>
          <div className="h-px flex-1 bg-[#1f293d]" />
        </div>

        <form noValidate onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div>
              <label
                className={`mb-1.5 block text-xs font-medium transition ${
                  errors.name ? 'text-[#ef5350]' : 'text-slate-300'
                }`}
              >
                Full Name
              </label>
              <div className="relative">
                <User
                  className={`pointer-events-none absolute left-3.5 top-3 h-4 w-4 ${
                    errors.name ? 'text-[#ef5350]' : 'text-slate-500'
                  }`}
                />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                  placeholder="Aman Puri"
                  className={`${inputClass(Boolean(errors.name))} pr-3.5`}
                />
              </div>
              {errors.name && (
                <p className="mt-1.5 text-xs text-[#ef5350]">{errors.name}</p>
              )}
            </div>
          )}

          <div>
            <label
              className={`mb-1.5 block text-xs font-medium transition ${
                errors.email ? 'text-[#ef5350]' : 'text-slate-300'
              }`}
            >
              Your Email Address
            </label>
            <div className="relative">
              <Mail
                className={`pointer-events-none absolute left-3.5 top-3 h-4 w-4 ${
                  errors.email ? 'text-[#ef5350]' : 'text-slate-500'
                }`}
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                placeholder="trader@tradeforge.dev"
                className={`${inputClass(Boolean(errors.email))} pr-3.5`}
              />
            </div>
            {errors.email && (
              <p className="mt-1.5 text-xs text-[#ef5350]">{errors.email}</p>
            )}
          </div>

          <div>
            <label
              className={`mb-1.5 block text-xs font-medium transition ${
                errors.password ? 'text-[#ef5350]' : 'text-slate-300'
              }`}
            >
              Password
            </label>
            <div className="relative">
              <Lock
                className={`pointer-events-none absolute left-3.5 top-3 h-4 w-4 ${
                  errors.password ? 'text-[#ef5350]' : 'text-slate-500'
                }`}
              />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                placeholder={isRegister ? 'Min 8 characters' : '••••••••'}
                className={`${inputClass(Boolean(errors.password))} pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-2.5 rounded-md p-1 text-slate-400 transition hover:text-slate-200"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1.5 text-xs text-[#ef5350]">{errors.password}</p>
            )}
          </div>

          {serverError && (
            <div className="rounded-xl border border-[#ef5350]/40 bg-[#ef5350]/10 px-3.5 py-2.5 text-xs text-[#ef5350]">
              {serverError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-400 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:from-emerald-400 hover:to-emerald-300 disabled:opacity-50"
          >
            <span>
              {submitting
                ? 'Signing in...'
                : isRegister
                  ? 'Get Started'
                  : 'Sign In'}
            </span>
            {!submitting && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>
      </div>
    </div>
  );
}
