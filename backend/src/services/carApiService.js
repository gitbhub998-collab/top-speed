import axios from 'axios';

const API_NINJAS_KEY = process.env.API_NINJAS_KEY;
const API_NINJAS_URL = 'https://api.api-ninjas.com/v1/cars';

// Maps an API-Ninjas record to our car shape. Missing values stay null:
// we never invent specs (power, speed, category, drivetrain) for a car.
const toNumberOrNull = (value) => {
  const number = Number(value);
  return value === null || value === undefined || value === '' || !Number.isFinite(number) ? null : number;
};

const toTextOrNull = (value) => {
  const text = typeof value === 'string' ? value.trim() : '';
  return text ? text : null;
};

export const mapApiCar = (car) => ({
  brand: toTextOrNull(car.make),
  model: toTextOrNull(car.model),
  year: toNumberOrNull(car.year),
  engine: {
    displacement: toNumberOrNull(car.engine?.displacement),
    cylinders: toNumberOrNull(car.engine?.cylinders),
    type: toTextOrNull(car.engine?.type),
  },
  horsepower: toNumberOrNull(car.horsepower),
  torque: toNumberOrNull(car.torque),
  fuelType: toTextOrNull(car.fuel_type),
  drivetrain: toTextOrNull(car.drive_type),
  acceleration: null,
  topSpeed: toNumberOrNull(car.top_speed_mph) === null ? null : Math.round(car.top_speed_mph * 1.60934),
  category: null,
  apiSource: 'api-ninjas',
  externalId: `${car.make}-${car.model}-${car.year}`,
});

export const getCarsByBrand = async (brand) => {
  try {
    const response = await axios.get(API_NINJAS_URL, {
      params: {
        make: brand,
        limit: 10,
      },
      headers: {
        'X-Api-Key': API_NINJAS_KEY,
      },
    });

    return response.data.map((car) => (mapApiCar(car)));
  } catch (error) {
    console.error('Error fetching from API-Ninjas:', error.message);
    throw new Error('Failed to fetch car data from API');
  }
};

export const getCarByModel = async (brand, model) => {
  try {
    const response = await axios.get(API_NINJAS_URL, {
      params: {
        make: brand,
        model: model,
        limit: 5,
      },
      headers: {
        'X-Api-Key': API_NINJAS_KEY,
      },
    });

    if (response.data.length === 0) {
      return null;
    }

    const car = response.data[0];
    return mapApiCar(car);
  } catch (error) {
    console.error('Error fetching from API-Ninjas:', error.message);
    return null;
  }
};
