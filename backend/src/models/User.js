const mongoose = require('mongoose');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
      match: [EMAIL_REGEX, 'Please provide a valid email address'],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
      select: false,
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
  },
  {
    timestamps: true,
  }
);

// Day-1 mandatory unique index on email
userSchema.index({ email: 1 }, { unique: true });

// Defense-in-depth: never leak passwordHash or __v in serialized responses
const sanitize = (doc, ret) => {
  delete ret.passwordHash;
  delete ret.__v;
  return ret;
};

userSchema.set('toJSON', { getters: true, virtuals: false, transform: sanitize });
userSchema.set('toObject', { getters: true, virtuals: false, transform: sanitize });

module.exports = mongoose.model('User', userSchema);
