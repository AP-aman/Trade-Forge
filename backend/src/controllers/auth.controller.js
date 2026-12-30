const crypto = require('crypto');
const env = require('../config/env');
const authService = require('../services/auth.service');
const { AUTH_COOKIE_NAME } = require('../middlewares/auth.middleware');

const OAUTH_STATE_COOKIE_NAME = 'tradeforge_oauth_state';
const DEFAULT_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const OAUTH_STATE_MAX_AGE_MS = 10 * 60 * 1000;

const isValidOAuthState = (cookieState, queryState) => {
  if (typeof cookieState !== 'string' || typeof queryState !== 'string') {
    return false;
  }
  const a = Buffer.from(cookieState);
  const b = Buffer.from(queryState);
  return a.length > 0 && a.length === b.length && crypto.timingSafeEqual(a, b);
};

const parseDurationMs = (value) => {
  if (typeof value !== 'string') return DEFAULT_COOKIE_MAX_AGE_MS;
  const match = value.trim().match(/^(\d+)([smhd])$/i);
  if (!match) return DEFAULT_COOKIE_MAX_AGE_MS;

  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };
  return amount * multipliers[unit];
};

const getBaseCookieOptions = () => ({
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
});

const getAuthCookieOptions = () => ({
  ...getBaseCookieOptions(),
  maxAge: parseDurationMs(env.JWT_EXPIRES_IN),
});

const register = async (req, res, next) => {
  try {
    const { user, wallet, token } = await authService.registerUser(req.body);

    res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());

    return res.status(201).json({
      success: true,
      data: { user, wallet },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { user, wallet, token } = await authService.loginUser(req.body);

    res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());

    return res.status(200).json({
      success: true,
      data: { user, wallet },
      error: null,
    });
  } catch (err) {
    return next(err);
  }
};

const logout = (req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, getBaseCookieOptions());

  return res.status(200).json({
    success: true,
    data: { message: 'Logged out successfully.' },
    error: null,
  });
};

const me = async (req, res, next) => {
  try {
    const profile = await authService.getCurrentUserProfile(req.user.userId);

    res.set('Cache-Control', 'no-store');
    return res.status(200).json({
      success: true,
      data: profile,
      error: null,
    });
  } catch (err) {
    return next(err);
  }
};

const getProviders = (req, res) => {
  return res.status(200).json({
    success: true,
    data: {
      googleEnabled: authService.isGoogleOAuthConfigured(),
    },
    error: null,
  });
};

const googleRedirect = (req, res) => {
  try {
    const state = crypto.randomBytes(24).toString('hex');
    const url = authService.buildGoogleAuthUrl(state);

    res.cookie(OAUTH_STATE_COOKIE_NAME, state, {
      ...getBaseCookieOptions(),
      path: '/api/v1/auth',
      maxAge: OAUTH_STATE_MAX_AGE_MS,
    });

    return res.redirect(url);
  } catch {
    return res.redirect(`${env.CORS_ORIGIN}/login?oauthError=not_configured`);
  }
};

const googleCallback = async (req, res) => {
  const cookieState = req.cookies?.[OAUTH_STATE_COOKIE_NAME];
  res.clearCookie(OAUTH_STATE_COOKIE_NAME, {
    ...getBaseCookieOptions(),
    path: '/api/v1/auth',
  });

  if (req.query?.error) {
    return res.redirect(`${env.CORS_ORIGIN}/login?oauthError=cancelled`);
  }

  if (!isValidOAuthState(cookieState, req.query?.state)) {
    return res.redirect(`${env.CORS_ORIGIN}/login?oauthError=invalid_state`);
  }

  try {
    const { token } = await authService.authenticateWithGoogleCode(
      req.query?.code
    );
    res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
    return res.redirect(`${env.CORS_ORIGIN}/`);
  } catch {
    return res.redirect(`${env.CORS_ORIGIN}/login?oauthError=auth_failed`);
  }
};

module.exports = {
  register,
  login,
  logout,
  me,
  getProviders,
  googleRedirect,
  googleCallback,
};
