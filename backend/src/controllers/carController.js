import crypto from 'node:crypto';
import { getCarsByBrand } from '../services/carApiService.js';
import { sanitizeCarInput } from '../utils/carValidation.js';
import { isCarCategory } from '../utils/carCategories.js';
import { fileTypeFromBuffer } from 'file-type';
import {
  getCarsPage,
  getCarBrands,
  getCarById as getCarByIdFromStore,
  createCar as createCarInStore,
  updateCar as updateCarInStore,
  deleteCar as deleteCarInStore,
  findCarByIdentity,
  getModifications,
  deleteModificationsByCarId,
  uploadCarImage,
} from '../services/supabaseDataService.js';

const IMAGE_DATA_URL_PATTERN = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/;
const MAX_CAR_IMAGE_BYTES = 2 * 1024 * 1024;

const badRequest = (message) => {
  const error = new Error(message);
  error.status = 400;
  return error;
};

// Non-data image values must be a site path or an http(s) URL.
const assertSafeImageReference = (image) => {
  if (image === null || image === undefined || image === '') return null;
  if (typeof image !== 'string' || image.length > 2048) throw badRequest('Image reference is invalid');
  if (image.startsWith('data:')) return image;
  if (image.startsWith('/') && !image.startsWith('//')) return image;
  try {
    const url = new URL(image);
    if (url.protocol === 'http:' || url.protocol === 'https:') return image;
  } catch {
    // fall through to the error below
  }
  throw badRequest('Image reference is invalid');
};

const persistCarImage = async (carId, image) => {
  if (typeof image !== 'string' || !image.startsWith('data:')) return assertSafeImageReference(image);
  const match = image.match(IMAGE_DATA_URL_PATTERN);
  if (!match) {
    const error = new Error('Upload a PNG, JPEG, or WebP image');
    error.status = 400;
    throw error;
  }
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > MAX_CAR_IMAGE_BYTES) {
    const error = new Error('Image must be smaller than 2MB after compression');
    error.status = 400;
    throw error;
  }
  const expectedMime = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
  const detectedType = await fileTypeFromBuffer(buffer);
  if (!detectedType || detectedType.mime !== expectedMime) {
    const error = new Error('The uploaded file type is invalid');
    error.status = 400;
    throw error;
  }
  return uploadCarImage(carId, buffer, expectedMime);
};

const MAX_PAGE_SIZE = 200;
const CAR_SORTS = ['brand', 'price-asc', 'price-desc', 'year-desc', 'hp-desc'];
const DEFAULT_PAGE_SIZE = 100;

// Reads an optional whole number from the query string. Bad input is a 400, not a silent default.
const readWholeNumber = (value, { fallback, min, max, name }) => {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !/^\d+$/.test(value)) throw badRequest(`${name} is invalid`);
  const number = Number(value);
  if (number < min || number > max) throw badRequest(`${name} is invalid`);
  return number;
};

export const getAllCars = async (req, res) => {
  try {
    const { brand, isVisible, includeHidden, category, q, limit, offset, sort } = req.query;
    if (sort !== undefined && !CAR_SORTS.includes(sort)) {
      return res.status(400).json({ error: 'sort is invalid' });
    }
    if ((includeHidden === 'true' || isVisible === 'false') && req.user?.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    if (category !== undefined && category !== 'all' && !isCarCategory(category)) {
      return res.status(400).json({ error: 'category is invalid' });
    }
    if (q !== undefined && typeof q !== 'string') {
      return res.status(400).json({ error: 'q is invalid' });
    }
    const pageLimit = readWholeNumber(limit, { fallback: DEFAULT_PAGE_SIZE, min: 1, max: MAX_PAGE_SIZE, name: 'limit' });
    const pageOffset = readWholeNumber(offset, { fallback: 0, min: 0, max: 100000, name: 'offset' });

    const { items: cars, total } = await getCarsPage({
      brand,
      isVisible,
      includeHidden,
      category: category === 'all' ? undefined : category,
      search: q,
      sort: sort ?? 'brand',
      limit: pageLimit,
      offset: pageOffset,
    });
    const modifications = await getModifications({ activeOnly: true });
    const carsWithModifications = cars.map((car) => ({
      ...car,
      modifications: modifications.filter((modification) => (
        modification.carId === car.id || modification.compatibleCarIds?.includes(car.id)
      )),
    }));
    res.set('X-Total-Count', String(total));
    res.json(carsWithModifications);
  } catch (error) {
    if (error.status) return res.status(error.status).json({ error: error.message });
    console.error('Error fetching cars:', error);
    res.status(500).json({ error: 'Failed to fetch cars from database' });
  }
};

export const getCarBrandList = async (req, res) => {
  try {
    res.json(await getCarBrands());
  } catch (error) {
    console.error('Error fetching car brands:', error);
    res.status(500).json({ error: 'Failed to fetch car brands' });
  }
};

export const getCarById = async (req, res) => {
  try {
    const { id } = req.params;
    const car = await getCarByIdFromStore(id, { includeHidden: req.user?.role === 'admin' });

    if (!car) {
      return res.status(404).json({ error: 'Car not found' });
    }

    const modifications = await getModifications({ carId: id, activeOnly: true });
    res.json({ car, modifications });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch car details' });
  }
};

export const createCar = async (req, res) => {
  try {
    const { value, errors } = sanitizeCarInput(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ error: errors.join('; ') });
    }
    if (req.body.id !== undefined && !(typeof req.body.id === 'string' && /^[A-Za-z0-9-]{1,64}$/.test(req.body.id))) {
      return res.status(400).json({ error: 'id is invalid' });
    }
    const carId = req.body.id || crypto.randomUUID();
    const imageUrl = await persistCarImage(carId, req.body.imageUrl);
    const carData = { ...value, id: carId, imageUrl };
    const car = await createCarInStore(carData);
    res.status(201).json(car);
  } catch (error) {
    console.error('Error creating car:', error);
    res.status(error.status || 500).json({ error: error.status ? error.message : 'Failed to create car' });
  }
};

export const updateCar = async (req, res) => {
  try {
    const { id } = req.params;
    const { value: updates, errors } = sanitizeCarInput(req.body, { partial: true });
    if (errors.length > 0) {
      return res.status(400).json({ error: errors.join('; ') });
    }
    if (Object.keys(updates).length === 0 && !Object.prototype.hasOwnProperty.call(req.body, 'imageUrl')) {
      return res.status(400).json({ error: 'No valid car fields to update' });
    }
    if (Object.prototype.hasOwnProperty.call(req.body, 'imageUrl')) {
      updates.imageUrl = await persistCarImage(id, req.body.imageUrl);
    }

    const car = await updateCarInStore(id, updates);

    if (!car) {
      return res.status(404).json({ error: 'Car not found' });
    }

    res.json(car);
  } catch (error) {
    console.error('Error updating car:', error);
    res.status(error.status || 500).json({ error: error.status ? error.message : 'Failed to update car' });
  }
};

export const deleteCar = async (req, res) => {
  try {
    const { id } = req.params;
    const car = await getCarByIdFromStore(id, { includeHidden: true });
    if (!car) {
      return res.status(404).json({ error: 'Car not found' });
    }

    await deleteModificationsByCarId(id);
    await deleteCarInStore(id);
    res.json({ message: 'Car deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete car' });
  }
};

export const importFromAPI = async (req, res) => {
  try {
    const { brand } = req.body;

    if (!brand) {
      return res.status(400).json({ error: 'Brand required' });
    }

    const apiCars = await getCarsByBrand(brand);
    const savedCars = [];

    for (const carData of apiCars) {
      const existingCar = await findCarByIdentity({
        brand: carData.brand,
        model: carData.model,
        year: carData.year,
      });

      if (!existingCar) {
        const saved = await createCarInStore(carData);
        savedCars.push(saved);
      }
    }

    res.status(201).json({
      message: `Imported ${savedCars.length} new cars`,
      cars: savedCars,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to import cars' });
  }
};
