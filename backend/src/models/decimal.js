const mongoose = require('mongoose');
const Decimal = require('decimal.js');

const { Decimal128 } = mongoose.Schema.Types;

/**
 * Converts a string, Decimal instance, or Decimal128 into Mongoose Decimal128.
 * Never accepts floating-point arithmetic; strings are preferred for precision.
 */
const toDecimal128 = (value) => {
  if (value === null || value === undefined) {
    return value;
  }

  if (value instanceof mongoose.Types.Decimal128) {
    return value;
  }

  if (typeof value === 'object' && value.$numberDecimal !== undefined) {
    return mongoose.Types.Decimal128.fromString(
      new Decimal(value.$numberDecimal).toFixed()
    );
  }

  if (Decimal.isDecimal(value)) {
    return mongoose.Types.Decimal128.fromString(value.toFixed());
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) {
      throw new Error('Decimal value cannot be an empty string');
    }
    return mongoose.Types.Decimal128.fromString(new Decimal(trimmed).toFixed());
  }

  throw new TypeError(
    `Expected decimal value as string, Decimal, or Decimal128; received ${typeof value}`
  );
};

/**
 * Converts a stored Decimal128 (or compatible value) to a plain string for JSON APIs.
 */
const decimalToString = (value) => {
  if (value === null || value === undefined) {
    return value;
  }

  if (typeof value === 'string') {
    return value;
  }

  if (typeof value === 'object' && value.$numberDecimal !== undefined) {
    return value.$numberDecimal;
  }

  return value.toString();
};

/**
 * Reusable Mongoose schema field definition enforcing Decimal128 storage
 * and string serialization.
 */
const decimalField = ({
  required = false,
  defaultValue,
  nonNegative = false,
  positive = false,
} = {}) => {
  const field = {
    type: Decimal128,
    required,
    set: toDecimal128,
    get: decimalToString,
  };

  if (defaultValue !== undefined) {
    field.default = () => toDecimal128(defaultValue);
  }

  if (nonNegative || positive) {
    field.validate = {
      validator(val) {
        if (val === null || val === undefined) return !required;
        const d = new Decimal(decimalToString(val));
        if (!d.isFinite()) return false;
        if (positive) return d.gt(0);
        return d.gte(0);
      },
      message: positive
        ? '{PATH} must be greater than 0'
        : '{PATH} cannot be negative',
    };
  }

  return field;
};

/**
 * Configures clean JSON/Object serialization so Decimal128 fields emit strings
 * and internal Mongoose __v metadata is stripped.
 */
const applySchemaTransforms = (schema) => {
  const transform = (doc, ret) => {
    delete ret.__v;
    return ret;
  };

  schema.set('toJSON', { getters: true, virtuals: false, transform });
  schema.set('toObject', { getters: true, virtuals: false, transform });
};

module.exports = {
  Decimal128,
  toDecimal128,
  decimalToString,
  decimalField,
  applySchemaTransforms,
};
