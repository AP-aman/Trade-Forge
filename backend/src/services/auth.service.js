const axios = require('axios');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const env = require('../config/env');
const { User, Wallet } = require('../models');
const { AppError } = require('../middlewares/error.middleware');

const BCRYPT_SALT_ROUNDS = 12;
const INITIAL_VIRTUAL_BALANCE = '100000.00';
const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO_URL = 'https://www.googleapis.com/oauth2/v3/userinfo';

const signAuthToken = (user) =>
  jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );

/**
 * Registers a new user and provisions their INR 1,00,000 virtual wallet atomically.
 */
const registerUser = async ({ name, email, password }) => {
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError(
      'An account with this email already exists.',
      409,
      'EMAIL_ALREADY_EXISTS'
    );
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
  const session = await mongoose.startSession();

  let createdUser;
  let createdWallet;

  try {
    await session.withTransaction(async () => {
      const [userDoc] = await User.create(
        [{ name, email, passwordHash }],
        { session }
      );

      const [walletDoc] = await Wallet.create(
        [
          {
            userId: userDoc._id,
            balance: INITIAL_VIRTUAL_BALANCE,
            lockedBalance: '0.00',
            currency: 'INR',
          },
        ],
        { session }
      );

      createdUser = userDoc;
      createdWallet = walletDoc;
    });
  } finally {
    await session.endSession();
  }

  const token = signAuthToken(createdUser);

  return {
    user: createdUser.toJSON(),
    wallet: createdWallet.toJSON(),
    token,
  };
};

/**
 * Authenticates an existing user by email and password.
 */
const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email }).select('+passwordHash');

  if (!user || !user.passwordHash) {
    throw new AppError(
      user && !user.passwordHash
        ? 'This account uses Google Sign-In. Please click "Continue with Google".'
        : 'Invalid email or password.',
      401,
      'INVALID_CREDENTIALS'
    );
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    throw new AppError(
      'Invalid email or password.',
      401,
      'INVALID_CREDENTIALS'
    );
  }

  const wallet = await Wallet.findOne({ userId: user._id });
  if (!wallet) {
    throw new AppError(
      'User wallet not found.',
      500,
      'WALLET_NOT_FOUND'
    );
  }

  const token = signAuthToken(user);

  return {
    user: user.toJSON(),
    wallet: wallet.toJSON(),
    token,
  };
};

/**
 * Fetches the authenticated user's profile and wallet.
 */
const getCurrentUserProfile = async (userId) => {
  const [user, wallet] = await Promise.all([
    User.findById(userId),
    Wallet.findOne({ userId }),
  ]);

  if (!user || !wallet) {
    throw new AppError(
      'Authentication required. Account not found.',
      401,
      'UNAUTHORIZED'
    );
  }

  return {
    user: user.toJSON(),
    wallet: wallet.toJSON(),
  };
};

const getGoogleConfig = () => ({
  clientId:
    env.GOOGLE_CLIENT_ID ||
    (env.NODE_ENV === 'test' ? process.env.GOOGLE_CLIENT_ID || '' : ''),
  clientSecret:
    env.GOOGLE_CLIENT_SECRET ||
    (env.NODE_ENV === 'test' ? process.env.GOOGLE_CLIENT_SECRET || '' : ''),
  callbackUrl: env.GOOGLE_CALLBACK_URL,
});

const isGoogleOAuthConfigured = () => {
  const { clientId, clientSecret } = getGoogleConfig();
  return Boolean(clientId && clientSecret);
};

/**
 * Builds the Google OAuth 2.0 consent screen URL with CSRF state parameter.
 */
const buildGoogleAuthUrl = (state) => {
  const { clientId, clientSecret, callbackUrl } = getGoogleConfig();
  if (!clientId || !clientSecret) {
    throw new AppError(
      'Google Sign-In is not configured on this server.',
      503,
      'GOOGLE_OAUTH_NOT_CONFIGURED'
    );
  }

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: callbackUrl,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'online',
    prompt: 'select_account',
    state,
  });

  return `${GOOGLE_AUTH_URL}?${params.toString()}`;
};

/**
 * Exchanges a Google authorization code, verifies user identity, finds or creates
 * the TradeForge user + INR 1,00,000 wallet in an ACID transaction, and issues JWT.
 */
const authenticateWithGoogleCode = async (code) => {
  const { clientId, clientSecret, callbackUrl } = getGoogleConfig();
  if (!clientId || !clientSecret) {
    throw new AppError(
      'Google Sign-In is not configured on this server.',
      503,
      'GOOGLE_OAUTH_NOT_CONFIGURED'
    );
  }

  if (!code || typeof code !== 'string') {
    throw new AppError(
      'Google authorization code is missing.',
      400,
      'OAUTH_CODE_MISSING'
    );
  }

  const tokenParams = new URLSearchParams({
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: callbackUrl,
    grant_type: 'authorization_code',
  });

  const tokenResponse = await axios.post(
    GOOGLE_TOKEN_URL,
    tokenParams.toString(),
    {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      timeout: 5000,
    }
  );

  const accessToken = tokenResponse.data?.access_token;
  if (!accessToken) {
    throw new AppError(
      'Failed to obtain access token from Google.',
      401,
      'OAUTH_TOKEN_ERROR'
    );
  }

  const profileResponse = await axios.get(GOOGLE_USERINFO_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
    timeout: 5000,
  });

  const profile = profileResponse.data;
  if (!profile?.sub || !profile?.email || profile.email_verified === false) {
    throw new AppError(
      'Google account email is missing or unverified.',
      401,
      'OAUTH_EMAIL_UNVERIFIED'
    );
  }

  const normalizedEmail = String(profile.email).trim().toLowerCase();
  const rawName = String(profile.name || '').trim();
  const safeName =
    rawName.length >= 2 ? rawName.slice(0, 100) : 'TradeForge Trader';

  const session = await mongoose.startSession();
  let userDoc;
  let walletDoc;

  try {
    await session.withTransaction(async () => {
      userDoc = await User.findOne({ email: normalizedEmail }, null, {
        session,
      });

      if (userDoc) {
        if (!userDoc.googleId) {
          userDoc.googleId = String(profile.sub);
          await userDoc.save({ session });
        }
        walletDoc = await Wallet.findOne({ userId: userDoc._id }, null, {
          session,
        });
        if (!walletDoc) {
          const [createdWallet] = await Wallet.create(
            [
              {
                userId: userDoc._id,
                balance: INITIAL_VIRTUAL_BALANCE,
                lockedBalance: '0.00',
                currency: 'INR',
              },
            ],
            { session }
          );
          walletDoc = createdWallet;
        }
      } else {
        const [createdUser] = await User.create(
          [
            {
              name: safeName,
              email: normalizedEmail,
              authProvider: 'google',
              googleId: String(profile.sub),
            },
          ],
          { session }
        );
        const [createdWallet] = await Wallet.create(
          [
            {
              userId: createdUser._id,
              balance: INITIAL_VIRTUAL_BALANCE,
              lockedBalance: '0.00',
              currency: 'INR',
            },
          ],
          { session }
        );
        userDoc = createdUser;
        walletDoc = createdWallet;
      }
    });
  } finally {
    await session.endSession();
  }

  const token = signAuthToken(userDoc);

  return {
    user: userDoc.toJSON(),
    wallet: walletDoc.toJSON(),
    token,
  };
};

module.exports = {
  BCRYPT_SALT_ROUNDS,
  INITIAL_VIRTUAL_BALANCE,
  isGoogleOAuthConfigured,
  registerUser,
  loginUser,
  getCurrentUserProfile,
  buildGoogleAuthUrl,
  authenticateWithGoogleCode,
};
