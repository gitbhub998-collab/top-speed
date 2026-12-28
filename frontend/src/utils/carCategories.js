// The seven catalog sections. Keep in sync with backend/src/utils/carCategories.js
// (the frontend cannot import backend files).
export const CAR_CATEGORIES = Object.freeze([
  'Sedan',
  'SUV',
  'Hatchback',
  'Sports',
  'Electric/Hybrid',
  'Luxury',
  'Pickup',
]);

// Old labels that may still be stored on rows created before sections existed.
export const LEGACY_CATEGORY_MAP = Object.freeze({
  Coupe: 'Sports',
  Truck: 'Pickup',
});

// Returns one of CAR_CATEGORIES, or null when the value is not a section.
export const toCarCategory = (value) => {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (CAR_CATEGORIES.includes(text)) return text;
  return LEGACY_CATEGORY_MAP[text] ?? null;
};
