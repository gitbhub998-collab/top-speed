import React, { useCallback, useEffect, useRef, useState } from 'react';
import { carService } from '../services/api';
import { AnimatedCard, PageTransition } from '../components/Animations';
import { Header, Footer } from '../components/Layout';
import { Zap, Gauge, Fuel, Wrench } from 'lucide-react';
import CarImage from '../components/CarImage';
import { Link, useNavigate } from 'react-router-dom';
import { formatPrice, formatSpec, formatSeconds, textOrDash } from '../utils/carFormat';
import { CAR_CATEGORIES } from '../utils/carCategories';

const PAGE_SIZE = 24;
const SEARCH_DELAY_MS = 300;

const SORT_OPTIONS = [
  { value: 'brand', label: 'Brand and model' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'year-desc', label: 'Newest first' },
  { value: 'hp-desc', label: 'Horsepower: high to low' },
];

const SECTION_TABS = ['All', ...CAR_CATEGORIES];

const LoadingState = () => (
  <div className="text-center py-8 sm:py-12">
    <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-white/10 border-t-orange-300 sm:h-12 sm:w-12"></div>
    <p className="text-xs sm:text-sm md:text-base text-gray-400 mt-3 sm:mt-4">Loading cars...</p>
  </div>
);

export const CarsPage = () => {
  const navigate = useNavigate();
  const [cars, setCars] = useState([]);
  const [total, setTotal] = useState(0);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [category, setCategory] = useState('All');
  const [selectedBrand, setSelectedBrand] = useState('All');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sort, setSort] = useState('brand');
  // Each fetch gets a number; only the newest one may update the page.
  const requestRef = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [search]);

  const buildParams = useCallback((offset) => {
    const params = { limit: PAGE_SIZE, offset, sort };
    if (category !== 'All') params.category = category;
    if (selectedBrand !== 'All') params.brand = selectedBrand;
    if (debouncedSearch) params.q = debouncedSearch;
    return params;
  }, [category, selectedBrand, debouncedSearch, sort]);

  // First page for the current filters.
  useEffect(() => {
    const requestId = ++requestRef.current;
    const fetchFirstPage = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await carService.getAllCars(buildParams(0));
        if (requestId !== requestRef.current) return;
        const items = Array.isArray(response.data) ? response.data : [];
        setCars(items);
        setTotal(Number(response.headers?.['x-total-count']) || items.length);
      } catch {
        if (requestId !== requestRef.current) return;
        setCars([]);
        setTotal(0);
        setError('We could not load the cars right now.');
      } finally {
        if (requestId === requestRef.current) setLoading(false);
      }
    };
    fetchFirstPage();
  }, [buildParams, reloadKey]);

  useEffect(() => {
    let cancelled = false;
    const fetchBrands = async () => {
      try {
        const response = await carService.getCarBrands();
        if (!cancelled && Array.isArray(response.data)) setBrands(response.data);
      } catch {
        if (!cancelled) setBrands([]);
      }
    };
    fetchBrands();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const loadMore = async () => {
    const requestId = ++requestRef.current;
    setLoadingMore(true);
    try {
      const response = await carService.getAllCars(buildParams(cars.length));
      if (requestId !== requestRef.current) return;
      const items = Array.isArray(response.data) ? response.data : [];
      setCars((current) => [...current, ...items]);
      setTotal(Number(response.headers?.['x-total-count']) || total);
    } catch {
      if (requestId === requestRef.current) setError('We could not load more cars right now.');
    } finally {
      if (requestId === requestRef.current) setLoadingMore(false);
    }
  };

  const hasFilters = category !== 'All' || selectedBrand !== 'All' || debouncedSearch !== '';

  return (
    <PageTransition>
      <div className="page-surface">
        <Header
          title="Car Catalog"
          subtitle="Browse and customize premium vehicles"
        />

        <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8 py-6 sm:py-12">
          <div role="tablist" aria-label="Car sections" className="mb-4 flex gap-2 overflow-x-auto pb-3 sm:mb-6 sm:gap-3">
            {SECTION_TABS.map((section) => (
              <button
                key={section}
                type="button"
                role="tab"
                aria-selected={category === section}
                onClick={() => setCategory(section)}
                className={`shrink-0 rounded-[var(--radius-sm)] px-3 py-2 text-xs font-semibold whitespace-nowrap transition sm:px-4 sm:text-sm ${
                  category === section
                    ? 'accent-button'
                    : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25 hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                {section}
              </button>
            ))}
          </div>

          <div className="mb-4 grid gap-3 sm:mb-6 md:grid-cols-[1fr_auto_auto] md:items-center">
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
              <label className="text-xs font-semibold text-slate-400 sm:text-sm" htmlFor="car-brand">Brand</label>
              <select
                id="car-brand"
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
                className="max-w-[12rem] rounded-[var(--radius-sm)] border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white focus:border-orange-300 focus:outline-none"
              >
                <option value="All">All brands</option>
                {brands.map((brand) => (
                  <option key={brand} value={brand}>{brand}</option>
                ))}
              </select>
            </div>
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

          {!loading && !error && (
            <p className="mb-4 text-xs text-slate-400 sm:text-sm" aria-live="polite">
              {total === 0 ? 'No cars found' : `Showing ${cars.length} of ${total} cars`}
              {hasFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setCategory('All');
                    setSelectedBrand('All');
                    setSearch('');
                  }}
                  className="ms-3 underline underline-offset-4 hover:text-white"
                >
                  Clear filters
                </button>
              )}
            </p>
          )}

          {loading ? (
            <LoadingState />
          ) : error && cars.length === 0 ? (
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
              {cars.map((car, idx) => (
                <AnimatedCard key={car._id} delay={Math.min(idx, 12) * 0.05}>
                  <Link
                    to={`/car-detail?carId=${car._id}`}
                    className="block group cursor-pointer h-full"
                  >
                    <div className="mb-4 flex aspect-[16/10] items-center justify-center overflow-hidden rounded-[var(--radius-md)] bg-gradient-to-br from-slate-800 to-slate-950 transition group-hover:brightness-110 sm:mb-5">
                      <CarImage
                        src={car.imageUrl}
                        brand={car.brand}
                        model={car.model}
                        className="w-full h-full object-cover group-hover:scale-105 transition"
                      />
                    </div>
                    <h3 className="mb-1 text-lg font-bold text-white transition group-hover:text-orange-200 sm:mb-2 sm:text-xl md:text-2xl">
                      {textOrDash(car.brand)} {textOrDash(car.model)}
                    </h3>
                    <p className="text-xs sm:text-sm text-gray-400 mb-1 sm:mb-2">
                      {textOrDash(car.year)}{car.category ? ` · ${car.category}` : ''}
                    </p>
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

          {!loading && error && cars.length > 0 && (
            <p className="mt-4 text-center text-sm text-red-200">{error}</p>
          )}

          {!loading && cars.length > 0 && cars.length < total && (
            <div className="mt-8 text-center">
              <button
                type="button"
                onClick={loadMore}
                disabled={loadingMore}
                className="accent-button px-5 py-2 text-sm rounded-lg font-semibold transition disabled:opacity-60"
              >
                {loadingMore ? 'Loading...' : 'Load more cars'}
              </button>
            </div>
          )}

          {!loading && !error && total === 0 && (
            <div className="text-center py-8 sm:py-12">
              <p className="text-sm sm:text-base md:text-lg text-gray-400">
                {hasFilters ? 'No cars match your filters.' : 'No cars are listed yet.'}
              </p>
            </div>
          )}
        </div>
      </div>

      <Footer />
    </PageTransition>
  );
};
