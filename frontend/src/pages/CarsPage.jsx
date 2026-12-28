import React, { useEffect, useMemo, useState } from 'react';
import { carService } from '../services/api';
import { AnimatedCard, PageTransition } from '../components/Animations';
import { Header, Footer } from '../components/Layout';
import { Zap, Gauge, Fuel, Wrench } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { formatPrice, formatSpec, formatSeconds, textOrDash, toNumberOrNull } from '../utils/carFormat';

const SORT_OPTIONS = [
  { value: 'default', label: 'Default order' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'year-desc', label: 'Newest first' },
  { value: 'hp-desc', label: 'Horsepower: high to low' },
];

// Puts unknown values last, whatever the direction.
const compareNullableNumbers = (a, b, direction) => {
  const first = toNumberOrNull(a);
  const second = toNumberOrNull(b);
  if (first === null && second === null) return 0;
  if (first === null) return 1;
  if (second === null) return -1;
  return direction * (first - second);
};

const sortCars = (list, sort) => {
  if (sort === 'default') return list;
  const sorted = [...list];
  sorted.sort((a, b) => {
    switch (sort) {
      case 'price-asc': return compareNullableNumbers(a.price, b.price, 1);
      case 'price-desc': return compareNullableNumbers(a.price, b.price, -1);
      case 'year-desc': return compareNullableNumbers(a.year, b.year, -1);
      case 'hp-desc': return compareNullableNumbers(a.horsepower, b.horsepower, -1);
      default: return 0;
    }
  });
  return sorted;
};

export const CarsPage = () => {
  const navigate = useNavigate();
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedBrand, setSelectedBrand] = useState('All');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('default');

  useEffect(() => {
    let cancelled = false;
    const fetchCars = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await carService.getAllCars();
        if (cancelled) return;
        setCars(Array.isArray(response.data) ? response.data : []);
      } catch {
        if (cancelled) return;
        setCars([]);
        setError('We could not load the cars right now.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchCars();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const brands = useMemo(() => {
    const names = [...new Set(cars.map((car) => car.brand).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    return ['All', ...names];
  }, [cars]);

  const visibleCars = useMemo(() => {
    const query = search.trim().toLowerCase();
    const matches = cars.filter((car) => {
      if (selectedBrand !== 'All' && car.brand !== selectedBrand) return false;
      if (!query) return true;
      return `${car.brand || ''} ${car.model || ''}`.toLowerCase().includes(query);
    });
    return sortCars(matches, sort);
  }, [cars, selectedBrand, search, sort]);

  return (
    <PageTransition>
      <div className="page-surface">
        <Header
          title="Car Catalog"
          subtitle="Browse and customize premium vehicles"
        />

        <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8 py-6 sm:py-12">
          <div className="mb-4 grid gap-3 sm:mb-6 sm:grid-cols-[1fr_auto] sm:items-center">
            <label className="sr-only" htmlFor="car-search">Search cars</label>
            <input
              id="car-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by brand or model"
              className="w-full rounded-[var(--radius-sm)] border border-white/10 bg-white/[0.04] px-4 py-2 text-sm text-white placeholder:text-slate-500 focus:border-orange-300 focus:outline-none"
            />
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-400 sm:text-sm" htmlFor="car-sort">Sort by</label>
              <select
                id="car-sort"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="rounded-[var(--radius-sm)] border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white focus:border-orange-300 focus:outline-none"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="mb-6 flex gap-2 overflow-x-auto pb-3 sm:mb-8 sm:gap-3">
            {brands.map((brand) => (
              <button
                key={brand}
                type="button"
                onClick={() => setSelectedBrand(brand)}
                aria-pressed={selectedBrand === brand}
                className={`shrink-0 rounded-[var(--radius-sm)] px-3 py-2 text-xs font-semibold whitespace-nowrap transition sm:px-4 sm:text-sm ${
                  selectedBrand === brand
                    ? 'accent-button'
                      : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25 hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                {brand}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="text-center py-8 sm:py-12">
              <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-white/10 border-t-orange-300 sm:h-12 sm:w-12"></div>
              <p className="text-xs sm:text-sm md:text-base text-gray-400 mt-3 sm:mt-4">Loading cars...</p>
            </div>
          ) : error ? (
            <div className="text-center py-8 sm:py-12">
              <p className="text-sm font-semibold text-red-200 sm:text-base md:text-lg">{error}</p>
              <button
                type="button"
                onClick={() => setReloadKey((key) => key + 1)}
                className="mt-4 accent-button px-4 py-2 text-sm rounded-lg font-semibold transition"
              >
                Try again
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 md:gap-6">
              {visibleCars.map((car, idx) => (
                <AnimatedCard key={car._id} delay={Math.min(idx, 12) * 0.05}>
                  <Link
                    to={`/car-detail?carId=${car._id}`}
                    className="block group cursor-pointer h-full"
                  >
                    <div className="mb-4 flex aspect-[16/10] items-center justify-center overflow-hidden rounded-[var(--radius-md)] bg-gradient-to-br from-slate-800 to-slate-950 transition group-hover:brightness-110 sm:mb-5">
                      {car.imageUrl ? (
                        <img
                          src={car.imageUrl}
                          alt={`${car.brand} ${car.model}`}
                          loading="lazy"
                          decoding="async"
                          width="800"
                          height="500"
                          className="w-full h-full object-cover group-hover:scale-105 transition"
                        />
                      ) : (
                        <div className="text-center">
                          <Wrench className="w-8 sm:w-10 md:w-12 h-8 sm:h-10 md:h-12 text-gray-600 mx-auto mb-1 sm:mb-2" />
                          <p className="text-xs sm:text-sm text-gray-500">No image available</p>
                        </div>
                      )}
                    </div>
                    <h3 className="mb-1 text-lg font-bold text-white transition group-hover:text-orange-200 sm:mb-2 sm:text-xl md:text-2xl">
                      {textOrDash(car.brand)} {textOrDash(car.model)}
                    </h3>
                    <p className="text-xs sm:text-sm text-gray-400 mb-1 sm:mb-2">{textOrDash(car.year)}</p>
                    <p className="mb-3 text-base font-bold text-orange-200 sm:mb-4 sm:text-lg md:text-xl">
                      {formatPrice(car.price)}
                    </p>
                    {car.modifications?.length > 0 && (
                      <div className="mb-4 rounded-[var(--radius-sm)] border border-orange-200/10 bg-orange-200/[0.04] p-3">
                        <p className="mb-2 text-[0.65rem] font-bold uppercase tracking-[0.12em] text-orange-100/70">Available upgrades</p>
                        <div className="space-y-1.5">
                          {car.modifications.slice(0, 3).map((modification) => (
                            <div key={modification._id || modification.id} className="flex items-center justify-between gap-3 text-xs">
                              <span className="min-w-0 truncate text-slate-300">{modification.name}</span>
                              <strong className="shrink-0 text-orange-200">
                                {modification.priceType === 'percentage'
                                  ? `${modification.price || 0}%`
                                  : `${Number(modification.price || 0).toLocaleString('en-US')} EGP`}
                              </strong>
                            </div>
                          ))}
                        </div>
                        {car.modifications.length > 3 && <p className="mt-2 text-[0.65rem] text-slate-500">+{car.modifications.length - 3} more upgrades</p>}
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-2 sm:gap-3 md:gap-4 mb-4 sm:mb-6">
                      <div className="metric-tile rounded-[var(--radius-sm)] border p-2 sm:p-3">
                        <Zap className="mb-1 h-3 w-3 text-orange-300 sm:h-4 sm:w-4" />
                        <p className="text-xs text-slate-400">Horsepower</p>
                        <p className="text-xs sm:text-sm text-white font-bold">{formatSpec(car.horsepower, 'HP')}</p>
                      </div>
                      <div className="metric-tile rounded-[var(--radius-sm)] border p-2 sm:p-3">
                        <Gauge className="mb-1 h-3 w-3 text-blue-300 sm:h-4 sm:w-4" />
                        <p className="text-xs text-slate-400">Top Speed</p>
                        <p className="text-xs sm:text-sm text-white font-bold">{formatSpec(car.topSpeed, 'km/h')}</p>
                      </div>
                      <div className="metric-tile rounded-[var(--radius-sm)] border p-2 sm:p-3">
                        <Fuel className="mb-1 h-3 w-3 text-orange-200 sm:h-4 sm:w-4" />
                        <p className="text-xs text-slate-400">Fuel Type</p>
                        <p className="text-xs sm:text-sm text-white font-bold">{textOrDash(car.fuelType)}</p>
                      </div>
                      <div className="metric-tile rounded-[var(--radius-sm)] border p-2 sm:p-3">
                        <Wrench className="mb-1 h-3 w-3 text-slate-300 sm:h-4 sm:w-4" />
                        <p className="text-xs text-slate-400">0-100 km/h</p>
                        <p className="text-xs sm:text-sm text-white font-bold">{formatSeconds(car.acceleration)}</p>
                      </div>
                    </div>
                  </Link>
                  <div className="flex gap-2 sm:gap-3">
                    <button
                      type="button"
                      onClick={() => navigate(`/car-detail?carId=${car._id}`)}
                      className="w-full accent-button py-1.5 sm:py-2 text-xs sm:text-sm md:text-base rounded-lg font-semibold transition"
                    >
                      View Details
                    </button>
                  </div>
                </AnimatedCard>
              ))}
            </div>
          )}

          {!loading && !error && visibleCars.length === 0 && (
            <div className="text-center py-8 sm:py-12">
              <p className="text-sm sm:text-base md:text-lg text-gray-400">
                {cars.length === 0 ? 'No cars are listed yet.' : 'No cars match your search.'}
              </p>
            </div>
          )}
        </div>
      </div>

      <Footer />
    </PageTransition>
  );
};
