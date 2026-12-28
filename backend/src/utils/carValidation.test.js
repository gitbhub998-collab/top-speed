import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeCarInput } from './carValidation.js';

const validCar = {
  brand: ' Ferrari ',
  model: '296 GTB',
  year: '2024',
  horsepower: 819,
  torque: null,
  acceleration: 2.9,
  topSpeed: 330,
  category: 'Sports',
  price: '5000000',
  isVisible: 'true',
  secret: 'drop me',
};

test('create keeps known fields, trims text and drops unknown fields', () => {
  const { value, errors } = sanitizeCarInput(validCar);
  assert.deepEqual(errors, []);
  assert.equal(value.brand, 'Ferrari');
  assert.equal(value.year, 2024);
  assert.equal(value.price, 5000000);
  assert.equal(value.isVisible, true);
  assert.equal(value.torque, null);
  assert.equal('secret' in value, false);
});

test('create requires brand, model, year and category', () => {
  const { errors } = sanitizeCarInput({ horsepower: 100 });
  assert.ok(errors.includes('brand is required'));
  assert.ok(errors.includes('model is required'));
  assert.ok(errors.includes('year is required'));
  assert.ok(errors.includes('category is required'));
});

test('category must be one of the seven catalog sections', () => {
  for (const category of ['Sedan', 'SUV', 'Hatchback', 'Sports', 'Electric/Hybrid', 'Luxury', 'Pickup']) {
    assert.deepEqual(sanitizeCarInput({ ...validCar, category }).errors, []);
  }
  assert.equal(sanitizeCarInput({ ...validCar, category: ' SUV ' }).value.category, 'SUV');
  assert.ok(sanitizeCarInput({ ...validCar, category: 'Coupe' }).errors.includes('category is invalid'));
  assert.ok(sanitizeCarInput({ ...validCar, category: 'suv' }).errors.includes('category is invalid'));
  assert.ok(sanitizeCarInput({ ...validCar, category: '' }).errors.includes('category is required'));
});

test('out-of-range and non-numeric values are rejected', () => {
  assert.ok(sanitizeCarInput({ ...validCar, year: 1800 }).errors.includes('year is invalid'));
  assert.ok(sanitizeCarInput({ ...validCar, price: -1 }).errors.includes('price is invalid'));
  assert.ok(sanitizeCarInput({ ...validCar, horsepower: 'fast' }).errors.includes('horsepower is invalid'));
  assert.ok(sanitizeCarInput({ ...validCar, horsepower: 12.5 }).errors.includes('horsepower is invalid'));
  assert.ok(sanitizeCarInput({ ...validCar, isVisible: 'yes' }).errors.includes('isVisible is invalid'));
});

test('updates can change the section but cannot blank it', () => {
  assert.deepEqual(sanitizeCarInput({ category: 'Pickup' }, { partial: true }).value, { category: 'Pickup' });
  assert.ok(sanitizeCarInput({ category: 'Truck' }, { partial: true }).errors.includes('category is invalid'));
  assert.ok(sanitizeCarInput({ category: null }, { partial: true }).errors.includes('category is required'));
});

test('updates are partial but cannot blank required fields', () => {
  const ok = sanitizeCarInput({ price: 1000 }, { partial: true });
  assert.deepEqual(ok.errors, []);
  assert.deepEqual(ok.value, { price: 1000 });

  const blanked = sanitizeCarInput({ brand: '   ' }, { partial: true });
  assert.ok(blanked.errors.includes('brand is required'));
});

test('engine accepts only the known keys with valid values', () => {
  const ok = sanitizeCarInput({ ...validCar, engine: { displacement: 2.9, cylinders: 6, type: 'V6', extra: 1 } }, { partial: true });
  assert.deepEqual(ok.errors, []);
  assert.deepEqual(ok.value.engine, { displacement: 2.9, cylinders: 6, type: 'V6' });
  assert.ok(sanitizeCarInput({ engine: 'V6' }, { partial: true }).errors.includes('engine is invalid'));
});

test('non-object bodies are rejected', () => {
  assert.deepEqual(sanitizeCarInput(null).errors, ['Request body must be a JSON object']);
  assert.deepEqual(sanitizeCarInput([]).errors, ['Request body must be a JSON object']);
});
