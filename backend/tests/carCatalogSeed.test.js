import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DEFAULT_SEED_PATH, MAX_PER_BRAND, validateCatalog } from '../scripts/load-cars-catalog.mjs';
import { sanitizeCarInput } from '../src/utils/carValidation.js';

const loadSeed = () => JSON.parse(readFileSync(DEFAULT_SEED_PATH, 'utf8'));

const validEntry = (overrides = {}) => ({
  brand: 'Test',
  model: 'Model One',
  year: 2026,
  category: 'SUV',
  imageUrl: null,
  meta: {
    egyptSold: true,
    specSource: 'https://example.com/spec',
    specsRead: '2026-12-28',
    priceEgp: null,
  },
  ...overrides,
});

test('seed file passes the dry-run checks', () => {
  const result = validateCatalog(loadSeed(), { imageDir: '/nonexistent' });
  assert.deepEqual(result.errors, []);
});

test('every seed entry is accepted by the admin car validator', () => {
  for (const entry of loadSeed().cars) {
    const { meta, imageUrl, ...car } = entry;
    const { errors } = sanitizeCarInput(car);
    assert.deepEqual(errors, [], `${entry.brand} ${entry.model}`);
  }
});

test('every seed entry has a source, an Egypt flag and a dated price when a price is set', () => {
  for (const entry of loadSeed().cars) {
    assert.match(entry.meta.specSource, /^https:\/\//, entry.model);
    assert.equal(typeof entry.meta.egyptSold, 'boolean', entry.model);
    if (entry.meta.priceEgp !== null) {
      assert.match(entry.meta.priceSource, /^https:\/\//, entry.model);
      assert.ok(entry.meta.priceRead, entry.model);
      assert.equal(entry.price, entry.meta.priceEgp, entry.model);
    } else {
      assert.equal(entry.price ?? null, null, `${entry.model} has a price without a source`);
    }
  }
});

test('no brand has more than the per-brand limit', () => {
  const counts = {};
  for (const entry of loadSeed().cars) counts[entry.brand] = (counts[entry.brand] ?? 0) + 1;
  for (const [brand, count] of Object.entries(counts)) {
    assert.ok(count <= MAX_PER_BRAND, `${brand} has ${count}`);
  }
});

test('a car above the per-brand limit is rejected', () => {
  const cars = Array.from({ length: MAX_PER_BRAND + 1 }, (_, i) => validEntry({ model: `M${i}` }));
  const result = validateCatalog({ cars }, { imageDir: '/nonexistent' });
  assert.ok(result.errors.some((e) => e.includes('the limit is')));
});

test('duplicate brand and model is rejected', () => {
  const cars = [validEntry(), validEntry({ model: 'model one' })];
  const result = validateCatalog({ cars }, { imageDir: '/nonexistent' });
  assert.ok(result.errors.some((e) => e.includes('duplicate')));
});

test('a price without a dated source is rejected', () => {
  const cars = [validEntry({ price: 100000 })];
  const result = validateCatalog({ cars }, { imageDir: '/nonexistent' });
  assert.ok(result.errors.length > 0);
});

test('an image must be a webp file from the repo images folder', () => {
  const cars = [validEntry({ imageUrl: 'https://example.com/car.jpg' })];
  const result = validateCatalog({ cars }, { imageDir: '/nonexistent' });
  assert.ok(result.errors.some((e) => e.includes('imageUrl')));
});

test('an unknown category is rejected', () => {
  const cars = [validEntry({ category: 'Coupe' })];
  const result = validateCatalog({ cars }, { imageDir: '/nonexistent' });
  assert.ok(result.errors.some((e) => e.includes('category')));
});
