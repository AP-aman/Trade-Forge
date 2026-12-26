const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const env = require('../config/env');
const { User, Wallet } = require('../models');
const { AppError } = require('../middlewares/error.middleware');

const BCRYPT_SALT_ROUNDS = 12;
const INITIAL_VIRTUAL_BALANCE = '100000.00';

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

  if (!user) {
    throw new AppError(
      'Invalid email or password.',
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

module.exports = {
  BCRYPT_SALT_ROUNDS,
  INITIAL_VIRTUAL_BALANCE,
  registerUser,
  loginUser,
  getCurrentUserProfile,
};
