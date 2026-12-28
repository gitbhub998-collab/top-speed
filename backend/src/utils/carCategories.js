// The seven catalog sections a car can belong to. Keep in sync with
// frontend/src/utils/carCategories.js (the frontend cannot import backend files).
export const CAR_CATEGORIES = Object.freeze([
  'Sedan',
  'SUV',
  'Hatchback',
  'Sports',
  'Electric/Hybrid',
  'Luxury',
  'Pickup',
]);

// Labels used before the section list existed. Only used to read old rows;
// new writes must use CAR_CATEGORIES.
export const LEGACY_CATEGORY_MAP = Object.freeze({
  Coupe: 'Sports',
  Truck: 'Pickup',
});

export const isCarCategory = (value) => CAR_CATEGORIES.includes(value);

// Maps a stored value to a section for display and filtering. Unknown values
// stay unknown (null) instead of being guessed.
export const toCarCategory = (value) => {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (isCarCategory(text)) return text;
  return LEGACY_CATEGORY_MAP[text] ?? null;
};
