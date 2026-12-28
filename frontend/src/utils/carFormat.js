// Display helpers for car data. Missing values are shown as a dash or
// "Price on request" so the page never shows a made-up 0 or "null".

export const MISSING_VALUE = '—';

const toFiniteNumber = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const number = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(number) ? number : null;
};

// "3,500,000 EGP", or "Price on request" when the price is not set.
export const formatPrice = (price) => {
  const number = toFiniteNumber(price);
  if (number === null || number < 0) return 'Price on request';
  return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(number)} EGP`;
};

// "510 HP", or a dash when unknown.
export const formatSpec = (value, unit) => {
  const number = toFiniteNumber(value);
  if (number === null) return MISSING_VALUE;
  return unit ? `${number} ${unit}` : String(number);
};

// "2.9 s", or a dash when unknown.
export const formatSeconds = (value) => {
  const number = toFiniteNumber(value);
  return number === null ? MISSING_VALUE : `${number.toFixed(1)} s`;
};

export const textOrDash = (value) => {
  if (value === null || value === undefined) return MISSING_VALUE;
  const text = String(value).trim();
  return text ? text : MISSING_VALUE;
};

export const toNumberOrNull = toFiniteNumber;
