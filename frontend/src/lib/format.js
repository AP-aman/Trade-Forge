import Decimal from 'decimal.js';

export const formatMoney = (value, quoteCurrency = 'INR') => {
  if (value === null || value === undefined || value === '') return '—';
  try {
    const dec = new Decimal(String(value));
    const fixed = dec.toFixed(2);
    const [intPart, decPart] = fixed.split('.');
    const sign = intPart.startsWith('-') ? '-' : '';
    const absInt = sign ? intPart.slice(1) : intPart;

    const locale = quoteCurrency === 'INR' ? 'en-IN' : 'en-US';
    const formattedInt = Number(absInt).toLocaleString(locale);
    const prefix = quoteCurrency === 'INR' ? '₹' : '$';
    return `${sign}${prefix}${formattedInt}.${decPart}`;
  } catch {
    return String(value);
  }
};

export const formatPrice = (value, precision = 2) => {
  if (value === null || value === undefined || value === '') return '—';
  try {
    return new Decimal(String(value)).toFixed(precision);
  } catch {
    return String(value);
  }
};

export const formatPercent = (value) => {
  if (value === null || value === undefined || value === '') return '0.00%';
  try {
    const dec = new Decimal(String(value));
    const sign = dec.gt(0) ? '+' : '';
    return `${sign}${dec.toFixed(2)}%`;
  } catch {
    return `${value}%`;
  }
};

export const formatDateTime = (isoOrDate) => {
  if (!isoOrDate) return '—';
  try {
    const d = new Date(isoOrDate);
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return String(isoOrDate);
  }
};

export const isPositive = (value) => {
  try {
    return new Decimal(String(value || 0)).gt(0);
  } catch {
    return false;
  }
};

export const isNegative = (value) => {
  try {
    return new Decimal(String(value || 0)).lt(0);
  } catch {
    return false;
  }
};
