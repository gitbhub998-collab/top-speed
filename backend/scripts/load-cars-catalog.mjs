// Checks the car catalog seed file and (later) loads it into the cars table.
//
// Usage:
//   node backend/scripts/load-cars-catalog.mjs --dry-run [path/to/cars-catalog.json]
//
// Only --dry-run is supported in this version. It validates every entry with
// the same rules the admin API uses and prints per-brand counts. It never
// connects to Supabase. A write mode will be added only after the owner
// approves loading the catalog into the live database.

import { existsSync, readFileSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sanitizeCarInput } from '../src/utils/carValidation.js';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '..', '..');
export const DEFAULT_SEED_PATH = join(repoRoot, 'backend', 'supabase', 'seed', 'cars-catalog.json');
export const IMAGE_DIR = join(repoRoot, 'frontend', 'public', 'images', 'cars');
export const MAX_PER_BRAND = 20;

const isHttpsUrl = (value) => {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
};

// Returns { errors, warnings, brands } without touching the database.
// `imageDir` is injectable so tests do not depend on the real folder.
export const validateCatalog = (seed, { imageDir = IMAGE_DIR } = {}) => {
  const errors = [];
  const warnings = [];
  const brands = {};
  const seen = new Set();

  if (!seed || typeof seed !== 'object' || !Array.isArray(seed.cars)) {
    return { errors: ['Seed file must contain a "cars" array'], warnings, brands };
  }

  seed.cars.forEach((entry, index) => {
    const label = `cars[${index}] ${entry?.brand ?? '?'} ${entry?.model ?? '?'}`;
    const { meta = {}, imageUrl = null, ...carFields } = entry ?? {};

    const { value, errors: fieldErrors } = sanitizeCarInput(carFields);
    for (const message of fieldErrors) errors.push(`${label}: ${message}`);

    // Keys that are not car columns are ignored by the validator. Warn if the
    // seed carries a key we do not know, so typos do not pass silently.
    const knownKeys = new Set(['brand', 'model', 'year', 'category', 'horsepower', 'torque',
      'acceleration', 'topSpeed', 'fuelType', 'drivetrain', 'price', 'description', 'engine', 'externalId']);
    for (const key of Object.keys(carFields)) {
      if (!knownKeys.has(key)) warnings.push(`${label}: unknown field "${key}" is ignored`);
    }

    // Image: null, or a webp file already stored in the repo images folder.
    if (imageUrl !== null) {
      if (typeof imageUrl !== 'string' || !imageUrl.startsWith('/images/cars/') || !imageUrl.endsWith('.webp')) {
        errors.push(`${label}: imageUrl must be null or /images/cars/<name>.webp`);
      } else {
        const fileName = imageUrl.slice('/images/cars/'.length);
        const filePath = join(imageDir, fileName);
        if (fileName.includes('/') || !isAbsolute(filePath) || !existsSync(filePath)) {
          errors.push(`${label}: image file not found in repo: ${fileName}`);
        }
      }
    }

    // Provenance: every entry needs a spec source and an Egypt sale flag.
    if (!meta || typeof meta !== 'object') {
      errors.push(`${label}: meta is required`);
    } else {
      if (!isHttpsUrl(meta.specSource)) errors.push(`${label}: meta.specSource must be an https URL`);
      if (typeof meta.egyptSold !== 'boolean') errors.push(`${label}: meta.egyptSold must be true or false`);
      if (meta.priceEgp !== null && meta.priceEgp !== undefined) {
        if (typeof meta.priceEgp !== 'number' || meta.priceEgp <= 0) errors.push(`${label}: meta.priceEgp must be a positive number or null`);
        if (!isHttpsUrl(meta.priceSource)) errors.push(`${label}: a price needs an https meta.priceSource`);
        if (!meta.priceRead) errors.push(`${label}: a price needs meta.priceRead (date)`);
        if (value.price !== meta.priceEgp) errors.push(`${label}: price and meta.priceEgp differ`);
      } else if (value.price !== undefined && value.price !== null) {
        errors.push(`${label}: price is set but meta.priceEgp is null`);
      }
    }

    // Duplicates and per-brand cap.
    const key = `${value.brand ?? entry?.brand}|${value.model ?? entry?.model}`.toLowerCase();
    if (seen.has(key)) errors.push(`${label}: duplicate brand and model`);
    seen.add(key);

    const brand = entry?.brand;
    if (typeof brand === 'string' && brand.trim()) {
      const counts = brands[brand] ?? (brands[brand] = { cars: 0, verifiedSpecs: 0, egyptPrice: 0, image: 0, egyptSold: 0 });
      counts.cars += 1;
      if (meta?.specsRead && isHttpsUrl(meta?.specSource)) counts.verifiedSpecs += 1;
      if (typeof meta?.priceEgp === 'number') counts.egyptPrice += 1;
      if (imageUrl) counts.image += 1;
      if (meta?.egyptSold === true) counts.egyptSold += 1;
    }
  });

  for (const [brand, counts] of Object.entries(brands)) {
    if (counts.cars > MAX_PER_BRAND) errors.push(`${brand}: ${counts.cars} cars, the limit is ${MAX_PER_BRAND}`);
  }

  return { errors, warnings, brands };
};

const printSummary = ({ errors, warnings, brands }, total) => {
  console.log(`Entries checked: ${total}`);
  console.log('Brand | cars | verified specs | Egypt price | image | sold in Egypt');
  for (const [brand, c] of Object.entries(brands)) {
    console.log(`${brand} | ${c.cars} | ${c.verifiedSpecs} | ${c.egyptPrice} | ${c.image} | ${c.egyptSold}`);
  }
  for (const w of warnings) console.log(`warning: ${w}`);
  for (const e of errors) console.log(`error: ${e}`);
  console.log(errors.length === 0 ? 'Dry run OK. Nothing was written.' : `Dry run failed with ${errors.length} error(s). Nothing was written.`);
};

const main = () => {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const pathArg = args.find((a) => !a.startsWith('--'));

  if (!dryRun) {
    console.error('Write mode is not enabled. Run with --dry-run. Loading the live database needs the owner approval first.');
    process.exit(2);
  }

  const seedPath = pathArg ? resolve(pathArg) : DEFAULT_SEED_PATH;
  const seed = JSON.parse(readFileSync(seedPath, 'utf8'));
  const result = validateCatalog(seed);
  printSummary(result, Array.isArray(seed.cars) ? seed.cars.length : 0);
  process.exit(result.errors.length === 0 ? 0 : 1);
};

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
