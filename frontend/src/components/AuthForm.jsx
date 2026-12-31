'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, Copy, Eye, EyeOff } from 'lucide-react';
import { TradeForgeBrandLockup } from '@/components/TradeForgeLogo';
import { useAuth } from '@/context/AuthContext';

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const OAUTH_ERROR_MESSAGES = {
  not_configured:
    'Google Sign-In needs GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET in backend/.env.',
  cancelled: 'Google Sign-In was cancelled.',
  invalid_state:
    'Google Sign-In started in a different browser window (e.g. editor preview), so your Chrome session did not have the security cookie. Click "Continue with Google" above right here in this browser to sign in.',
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
  const { user, isAuthenticated, loading, login, register, logout } = useAuth();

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
  const [oauthErrorCode, setOauthErrorCode] = useState(null);
  const [webviewBlockedHint, setWebviewBlockedHint] = useState(false);
  const [copiedLoginUrl, setCopiedLoginUrl] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const oauthErr = params.get('oauthError');
    if (oauthErr) {
      setOauthErrorCode(oauthErr);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('oauthError')) return;
    }
    if (oauthErrorCode) return;
    if (!loading && isAuthenticated) {
      router.replace('/');
    }
  }, [loading, isAuthenticated, oauthErrorCode, router]);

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
    if (
      typeof navigator !== 'undefined' &&
      /\bAntigravity\b/i.test(navigator.userAgent)
    ) {
      setWebviewBlockedHint(true);
      return;
    }
    window.location.href = `${API_BASE}/auth/google`;
  };

  const handleCopyLoginUrl = async () => {
    const targetUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : 'http://localhost:3000/login';
    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopiedLoginUrl(true);
      window.setTimeout(() => setCopiedLoginUrl(false), 2000);
    } catch {
      setCopiedLoginUrl(false);
    }
  };

  const inputClass = (hasErr) =>
    `w-full rounded-xl border bg-[#181a1d] px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition ${
      hasErr
        ? 'border-[#ef5350] focus:border-[#ef5350] focus:ring-2 focus:ring-[#ef5350]/20'
        : 'border-[#2a2c30] focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20'
    }`;

  return (
    <div className="relative mx-auto my-8 max-w-[430px]">
      {/* Outer matte parrot-green aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-3 rounded-[28px] bg-emerald-400/10 blur-2xl"
      />

      <div className="relative overflow-hidden rounded-2xl border border-[#26282b] bg-[#121315] shadow-2xl">
        {/* Vertical parrot green aurora rays fading into matte black */}
        <div
          aria-hidden="true"
          className="aurora-rays pointer-events-none absolute inset-x-0 top-0 h-44"
        />

        <div className="relative px-7 pb-7 pt-9">
          {/* Top Brand Lockup & Welcome Heading */}
          <div className="mb-6 text-center">
            <div className="mb-4 flex justify-center">
              <TradeForgeBrandLockup size={36} showTagline />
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
            className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#2a2c30] bg-[#181a1d] py-2.5 text-sm font-medium text-white transition hover:border-emerald-400/50 hover:bg-[#1f2125]"
          >
            <GoogleIcon />
            <span>Continue with Google</span>
          </button>

          {webviewBlockedHint && (
            <div className="mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
              <p className="font-semibold text-amber-300">
                Open this page in Chrome for Google Sign-In
              </p>
              <p className="mt-1 leading-relaxed text-amber-100/90">
                Antigravity&apos;s preview pane hands Google login off to Chrome,
                which splits browser cookies. Open this URL directly in Chrome
                so sign-in finishes cleanly.
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyLoginUrl}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-[#08090a] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#5ef316] transition hover:border-[#5ef316]"
                >
                  {copiedLoginUrl ? (
                    <>
                      <Check className="h-3 w-3" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Copy Chrome URL
                    </>
                  )}
                </button>
                <a
                  href={`${API_BASE}/auth/google`}
                  className="font-mono text-[11px] text-slate-300 underline hover:text-white"
                >
                  Continue anyway
                </a>
              </div>
            </div>
          )}

          {oauthErrorCode && (
            <div className="mt-3 rounded-xl border border-[#ef5350]/40 bg-[#ef5350]/10 px-3.5 py-2.5 text-xs text-[#ef5350]">
              <p>
                {OAUTH_ERROR_MESSAGES[oauthErrorCode] ||
                  'Authentication error occurred.'}
              </p>
              {isAuthenticated && user?.email && (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#ef5350]/25 pt-2 text-[11px] text-slate-300">
                  <span>
                    Active session:{' '}
                    <strong className="text-white">{user.email}</strong> (
                    {user.role}). Retrying Google Sign-In above will switch accounts.
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await logout();
                      setOauthErrorCode(null);
                      if (typeof window !== 'undefined') {
                        window.history.replaceState(
                          null,
                          '',
                          window.location.pathname
                        );
                      }
                    }}
                    className="font-semibold text-emerald-400 hover:text-emerald-300"
                  >
                    Logout first
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="my-5 flex items-center gap-3 text-xs text-slate-500">
            <div className="h-px flex-1 bg-[#242629]" />
            <span>Or</span>
            <div className="h-px flex-1 bg-[#242629]" />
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
                  className="h-3.5 w-3.5 rounded border-[#2d3035] bg-[#181a1d] accent-[#5ef316]"
                />
                <span>Remember me</span>
              </label>
              <span className="text-[11px] text-slate-500">
                Paper Account · ₹1,00,000
              </span>
            </div>

            {serverError && (
              <div className="rounded-xl border border-[#ef5350]/40 bg-[#ef5350]/10 px-3.5 py-2.5 text-xs text-[#ef5350]">
                <p>{serverError}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="tf-btn-emerald w-full py-3 text-sm"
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
