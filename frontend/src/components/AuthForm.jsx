'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Activity, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const OAUTH_ERROR_MESSAGES = {
  not_configured:
    'Google Sign-In needs GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET in backend/.env.',
  cancelled: 'Google Sign-In was cancelled.',
  invalid_state: 'Session check expired. Please try Google Sign-In again.',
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
  const [rememberMe, setRememberMe] = useState(true);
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
    `w-full rounded-xl border bg-[#161b23] px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition ${
      hasErr
        ? 'border-[#ef5350] focus:border-[#ef5350] focus:ring-2 focus:ring-[#ef5350]/20'
        : 'border-[#253042] focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20'
    }`;

  return (
    <div className="relative mx-auto my-8 max-w-[430px]">
      {/* Outer dark emerald aura matching TradeForge palette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-3 rounded-[28px] bg-emerald-500/10 blur-2xl"
      />

      <div className="relative overflow-hidden rounded-2xl border border-[#222c3c] bg-[#0e1218] shadow-2xl">
        {/* Vertical emerald aurora rays fading seamlessly into dark surface */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-44"
          style={{
            background:
              'linear-gradient(180deg, rgba(16,185,129,0.24) 0%, rgba(16,185,129,0.06) 55%, rgba(14,18,24,0) 100%), repeating-linear-gradient(90deg, rgba(16,185,129,0.14) 0px, rgba(16,185,129,0.02) 10px, rgba(52,211,153,0.18) 18px, rgba(14,18,24,0) 34px)',
            WebkitMaskImage:
              'linear-gradient(180deg, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.5) 55%, rgba(0,0,0,0) 100%)',
            maskImage:
              'linear-gradient(180deg, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.5) 55%, rgba(0,0,0,0) 100%)',
          }}
        />

        <div className="relative px-7 pb-7 pt-9">
          {/* Top Brand Lockup & Welcome Heading */}
          <div className="mb-6 text-center">
            <div className="mb-3.5 inline-flex items-center justify-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 text-slate-950 shadow-md shadow-emerald-500/30">
                <Activity className="h-4 w-4 stroke-[2.5]" />
              </div>
              <span className="text-lg font-bold tracking-tight text-white">
                Trade<span className="text-emerald-400">Forge</span>
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-white">
              {isRegister ? 'Create Account' : 'Welcome Back'}
            </h1>
            <p className="mt-1.5 text-xs text-slate-400">
              {isRegister
                ? 'Start paper trading with ₹1,00,000 virtual capital'
                : 'Please enter your details to access dashboard'}
            </p>
          </div>

          {/* Google OAuth Button */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#263042] bg-[#161b23] py-2.5 text-sm font-medium text-white transition hover:border-emerald-500/40 hover:bg-[#1b222c]"
          >
            <GoogleIcon />
            <span>Continue with Google</span>
          </button>

          <div className="my-5 flex items-center gap-3 text-xs text-slate-500">
            <div className="h-px flex-1 bg-[#1e2633]" />
            <span>Or</span>
            <div className="h-px flex-1 bg-[#1e2633]" />
          </div>

          <form noValidate onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <div>
                <label
                  className={`mb-1.5 block text-xs font-medium transition ${
                    errors.name ? 'text-[#ef5350]' : 'text-slate-200'
                  }`}
                >
                  Full Name <span className="text-[#ef5350]">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                  placeholder="Enter Full Name"
                  className={inputClass(Boolean(errors.name))}
                />
                {errors.name && (
                  <p className="mt-1.5 text-xs text-[#ef5350]">{errors.name}</p>
                )}
              </div>
            )}

            <div>
              <label
                className={`mb-1.5 block text-xs font-medium transition ${
                  errors.email ? 'text-[#ef5350]' : 'text-slate-200'
                }`}
              >
                E-mail Address <span className="text-[#ef5350]">*</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                placeholder="Enter Email ID"
                className={inputClass(Boolean(errors.email))}
              />
              {errors.email && (
                <p className="mt-1.5 text-xs text-[#ef5350]">{errors.email}</p>
              )}
            </div>

            <div>
              <label
                className={`mb-1.5 block text-xs font-medium transition ${
                  errors.password ? 'text-[#ef5350]' : 'text-slate-200'
                }`}
              >
                Password <span className="text-[#ef5350]">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                  placeholder="Enter Password"
                  className={`${inputClass(Boolean(errors.password))} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-3 rounded-md p-0.5 text-slate-400 transition hover:text-slate-200"
                >
                  {showPassword ? (
                    <Eye className="h-4 w-4" />
                  ) : (
                    <EyeOff className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1.5 text-xs text-[#ef5350]">
                  {errors.password}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between pt-0.5 text-xs">
              <label className="inline-flex cursor-pointer items-center gap-2 text-slate-300">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-[#2d384b] bg-[#161b23] accent-emerald-500"
                />
                <span>Remember me</span>
              </label>
              <span className="text-[11px] text-slate-500">
                Paper Account · ₹1,00,000
              </span>
            </div>

            {serverError && (
              <div className="rounded-xl border border-[#ef5350]/40 bg-[#ef5350]/10 px-3.5 py-2.5 text-xs text-[#ef5350]">
                {serverError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-gradient-to-r from-[#0fa958] to-[#1cc96e] py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-500/20 transition hover:from-[#12b862] hover:to-[#24d878] disabled:opacity-50"
            >
              {submitting
                ? 'Please wait...'
                : isRegister
                  ? 'Sign Up'
                  : 'Sign in'}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-400">
            {isRegister ? (
              <>
                Already have an account?{' '}
                <Link
                  href="/login"
                  className="font-semibold text-emerald-400 hover:text-emerald-300"
                >
                  Sign in
                </Link>
              </>
            ) : (
              <>
                Don&apos;t have an account yet?{' '}
                <Link
                  href="/register"
                  className="font-semibold text-emerald-400 hover:text-emerald-300"
                >
                  Sign Up
                </Link>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
