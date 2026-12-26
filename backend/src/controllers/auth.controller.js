const env = require('../config/env');
const authService = require('../services/auth.service');
const { AUTH_COOKIE_NAME } = require('../middlewares/auth.middleware');

const DEFAULT_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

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

    return res.status(200).json({
      success: true,
      data: profile,
      error: null,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  register,
  login,
  logout,
  me,
};
