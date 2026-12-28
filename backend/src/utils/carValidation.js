import { isCarCategory } from './carCategories.js';

// Validates and whitelists car input from the admin API.
// Unknown fields are dropped, so clients cannot write arbitrary columns.
// Missing optional specs stay null: we never invent a value for a car.
// category is required on create and must be one of CAR_CATEGORIES.

const MAX_TEXT = 200;
const MAX_DESCRIPTION = 5000;
const MIN_YEAR = 1886;
const MAX_PRICE = 1e10;

const isBlank = (value) => value === undefined || value === null || (typeof value === 'string' && value.trim() === '');

const toText = (value, { max = MAX_TEXT } = {}) => {
  if (isBlank(value)) return null;
  if (typeof value !== 'string') return undefined;
  const text = value.trim();
  return text.length > max ? undefined : text;
};

const toInteger = (value, { min, max }) => {
  if (isBlank(value)) return null;
  const number = typeof value === 'string' ? Number(value.trim()) : value;
  if (typeof number !== 'number' || !Number.isInteger(number) || number < min || number > max) return undefined;
  return number;
};

const toDecimal = (value, { min, max }) => {
  if (isBlank(value)) return null;
  const number = typeof value === 'string' ? Number(value.trim()) : value;
  if (typeof number !== 'number' || !Number.isFinite(number) || number < min || number > max) return undefined;
  return number;
};

const toBoolean = (value) => {
  if (value === undefined) return undefined;
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return undefined;
};

const currentMaxYear = () => new Date().getFullYear() + 2;

// The category must be one of the seven catalog sections (exact match).
const toCategory = (value) => {
  if (isBlank(value)) return null;
  if (typeof value !== 'string') return undefined;
  const text = value.trim();
  return isCarCategory(text) ? text : undefined;
};

// Field rules: name -> parser. `required` fields must be present on create.
const RULES = {
  brand: { parse: (v) => toText(v), required: true, label: 'brand' },
  model: { parse: (v) => toText(v), required: true, label: 'model' },
  year: { parse: (v) => toInteger(v, { min: MIN_YEAR, max: currentMaxYear() }), required: true, label: 'year' },
  horsepower: { parse: (v) => toInteger(v, { min: 0, max: 5000 }), label: 'horsepower' },
  torque: { parse: (v) => toInteger(v, { min: 0, max: 5000 }), label: 'torque' },
  acceleration: { parse: (v) => toDecimal(v, { min: 0, max: 100 }), label: 'acceleration' },
  topSpeed: { parse: (v) => toDecimal(v, { min: 0, max: 600 }), label: 'topSpeed' },
  fuelType: { parse: (v) => toText(v, { max: 50 }), label: 'fuelType' },
  drivetrain: { parse: (v) => toText(v, { max: 50 }), label: 'drivetrain' },
  category: { parse: (v) => toCategory(v), required: true, label: 'category' },
  price: { parse: (v) => toDecimal(v, { min: 0, max: MAX_PRICE }), label: 'price' },
  description: { parse: (v) => toText(v, { max: MAX_DESCRIPTION }), label: 'description' },
  externalId: { parse: (v) => toText(v, { max: MAX_TEXT }), label: 'externalId' },
  isVisible: { parse: (v) => toBoolean(v), label: 'isVisible' },
  engine: {
    parse: (v) => {
      if (isBlank(v)) return null;
      if (typeof v !== 'object' || Array.isArray(v)) return undefined;
      const engine = {};
      for (const key of ['displacement', 'cylinders', 'type']) {
        if (v[key] === undefined) continue;
        if (key === 'type') {
          const text = toText(v[key], { max: 100 });
          if (text === undefined) return undefined;
          engine[key] = text;
        } else {
          const number = toDecimal(v[key], { min: 0, max: 100 });
          if (number === undefined) return undefined;
          engine[key] = number;
        }
      }
      return engine;
    },
    label: 'engine',
  },
};

// Returns { value, errors }. `value` holds only the known fields that were sent.
// When `partial` is true (updates) required fields may be absent.
export const sanitizeCarInput = (body, { partial = false } = {}) => {
  const errors = [];
  const value = {};
  const source = body && typeof body === 'object' && !Array.isArray(body) ? body : null;

  if (!source) {
    return { value, errors: ['Request body must be a JSON object'] };
  }

  for (const [key, rule] of Object.entries(RULES)) {
    const present = Object.prototype.hasOwnProperty.call(source, key);
    if (!present) {
      if (rule.required && !partial) errors.push(`${rule.label} is required`);
      continue;
    }
    const parsed = rule.parse(source[key]);
    if (parsed === undefined) {
      errors.push(`${rule.label} is invalid`);
      continue;
    }
    if (rule.required && parsed === null) {
      errors.push(`${rule.label} is required`);
      continue;
    }
    value[key] = parsed;
  }

  return { value, errors };
};

export const CAR_FIELDS = Object.keys(RULES);
