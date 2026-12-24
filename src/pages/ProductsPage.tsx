import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, Search, X } from 'lucide-react';
import { api } from '../lib/api';
import { useStore } from '../context/StoreContext';
import type { Product } from '../shared/types';
import { ProductCard } from '../components/ProductCard';

export function ProductsPage() {
  const { categories } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const selectedCategory = searchParams.get('category') || 'all';
  const searchQuery = searchParams.get('search') || '';
  const selectedDiameter = searchParams.get('rim_diameter') || '';
  const selectedWidth = searchParams.get('rim_width') || '';
  const selectedMaterial = searchParams.get('material') || '';
  const selectedFinish = searchParams.get('finish') || '';
  const selectedApplication = searchParams.get('vehicle_application') || '';
  const minPrice = searchParams.get('min_price') || '';
  const maxPrice = searchParams.get('max_price') || '';
  const inStockOnly = searchParams.get('in_stock') === 'true';
  const sortBy = searchParams.get('sort') || 'featured';

  const [localSearch, setLocalSearch] = useState(searchQuery);

  useEffect(() => {
    setLocalSearch(searchQuery);
  }, [searchQuery]);

  // Load unfiltered list once for dynamic facet options
  useEffect(() => {
    api
      .getProducts()
      .then((data) => {
        if (Array.isArray(data)) setAllProducts(data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .getProducts({
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        search: searchQuery || undefined,
        rim_diameter: selectedDiameter || undefined,
        rim_width: selectedWidth || undefined,
        material: selectedMaterial || undefined,
        finish: selectedFinish || undefined,
        vehicle_application: selectedApplication || undefined,
        min_price: minPrice || undefined,
        max_price: maxPrice || undefined,
        in_stock: inStockOnly ? 'true' : undefined,
        sort: sortBy,
      })
      .then((data) => {
        if (active && Array.isArray(data)) setProducts(data);
      })
      .catch(() => {
        if (active) setError('Unable to load wheel rims right now. Please try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [
    selectedCategory,
    searchQuery,
    selectedDiameter,
    selectedWidth,
    selectedMaterial,
    selectedFinish,
    selectedApplication,
    minPrice,
    maxPrice,
    inStockOnly,
    sortBy,
  ]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') next.delete(key);
    else next.set(key, value);
    setSearchParams(next);
  };

  const resetFilters = () => {
    setSearchParams({});
    setLocalSearch('');
  };

  const facets = useMemo(() => {
    const diameters = Array.from(new Set(allProducts.map((p) => p.rim_diameter).filter(Boolean))).sort();
    const widths = Array.from(new Set(allProducts.map((p) => p.rim_width).filter(Boolean))).sort();
    const materials = Array.from(new Set(allProducts.map((p) => p.material).filter(Boolean))).sort();
    const finishes = Array.from(new Set(allProducts.map((p) => p.finish).filter(Boolean))).sort();
    const applications = Array.from(new Set(allProducts.map((p) => p.vehicle_application).filter(Boolean))).sort();
    return { diameters, widths, materials, finishes, applications };
  }, [allProducts]);

  const activeFilterCount = [
    selectedCategory !== 'all',
    searchQuery,
    selectedDiameter,
    selectedWidth,
    selectedMaterial,
    selectedFinish,
    selectedApplication,
    minPrice,
    maxPrice,
    inStockOnly,
  ].filter(Boolean).length;

  const filterPanel = (
    <div className="space-y-5 text-sm">
      <div className="flex items-center justify-between pb-3 border-b border-[#BFC8D2]/60">
        <span className="font-display text-xl font-bold text-[#12345A]">Filters</span>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-semibold text-[#E53935] hover:underline cursor-pointer"
          >
            Clear all
          </button>
        )}
      </div>

      <div className="space-y-2">
        <label className="text-xs font-semibold text-[#12345A]">Category</label>
        <select
          value={selectedCategory}
          onChange={(e) => updateParam('category', e.target.value)}
          className="w-full bg-white border border-[#BFC8D2] rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
        >
          <option value="all">All Approved Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <label className="text-xs font-semibold text-[#12345A]">Vehicle Application</label>
        <select
          value={selectedApplication}
          onChange={(e) => updateParam('vehicle_application', e.target.value)}
          className="w-full bg-white border border-[#BFC8D2] rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
        >
          <option value="">All Applications</option>
          {facets.applications.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[#12345A]">Diameter</label>
          <select
            value={selectedDiameter}
            onChange={(e) => updateParam('rim_diameter', e.target.value)}
            className="w-full bg-white border border-[#BFC8D2] rounded-md px-2.5 py-2 text-xs font-mono-num focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
          >
            <option value="">Any</option>
            {facets.diameters.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[#12345A]">Width</label>
          <select
            value={selectedWidth}
            onChange={(e) => updateParam('rim_width', e.target.value)}
            className="w-full bg-white border border-[#BFC8D2] rounded-md px-2.5 py-2 text-xs font-mono-num focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
          >
            <option value="">Any</option>
            {facets.widths.map((w) => (
              <option key={w} value={w}>{w}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-xs font-semibold text-[#12345A]">Material</label>
        <select
          value={selectedMaterial}
          onChange={(e) => updateParam('material', e.target.value)}
          className="w-full bg-white border border-[#BFC8D2] rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
        >
          <option value="">All Materials</option>
          {facets.materials.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <label className="text-xs font-semibold text-[#12345A]">Finish</label>
        <select
          value={selectedFinish}
          onChange={(e) => updateParam('finish', e.target.value)}
          className="w-full bg-white border border-[#BFC8D2] rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
        >
          <option value="">All Finishes</option>
          {facets.finishes.map((f) => (
            <option key={f} value={f}>{f}</option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <label className="text-xs font-semibold text-[#12345A]">Price Range (INR)</label>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min"
            value={minPrice}
            onChange={(e) => updateParam('min_price', e.target.value)}
            className="w-full bg-white border border-[#BFC8D2] rounded-md px-3 py-2 text-xs font-mono-num focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
          />
          <input
            type="number"
            min="0"
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => updateParam('max_price', e.target.value)}
            className="w-full bg-white border border-[#BFC8D2] rounded-md px-3 py-2 text-xs font-mono-num focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
          />
        </div>
      </div>

      <label className="flex items-center gap-2.5 text-sm text-[#202938] cursor-pointer pt-1">
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(e) => updateParam('in_stock', e.target.checked ? 'true' : '')}
          className="w-4 h-4 accent-[#12345A]"
        />
        In stock only
      </label>
    </div>
  );

  return (
    <div className="bg-[#F4F6F8] min-h-screen">
      <div className="bg-white border-b border-[#BFC8D2]/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <p className="text-xs font-semibold tracking-wider text-[#2878B9]">PRODUCT CATALOG</p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#12345A] mt-1">
            Commercial, Agricultural &amp; Industrial Wheel Rims
          </h1>
          <p className="text-sm text-[#202938]/75 mt-2 max-w-2xl">
            Browse our full manufacturing line of wheel rims for trucks, buses, LCVs, trailers, tractors, and industrial equipment.
          </p>

          {/* Category Quick Switch Bar */}
          <div className="mt-6 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => updateParam('category', 'all')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-[#12345A] text-white'
                  : 'bg-[#F4F6F8] text-[#12345A] hover:bg-[#BFC8D2]/40'
              }`}
            >
              All Rims
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => updateParam('category', cat.id)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-[#12345A] text-white'
                    : 'bg-[#F4F6F8] text-[#12345A] hover:bg-[#BFC8D2]/40'
                }`}
              >
                {cat.name.replace(' Wheel Rims', '')}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="bg-white border border-[#BFC8D2]/70 rounded-lg p-5 sticky top-24">
            {filterPanel}
          </div>
        </aside>

        {/* Product Results */}
        <div className="lg:col-span-9 space-y-6">
          <div className="bg-white border border-[#BFC8D2]/70 rounded-lg p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateParam('search', localSearch.trim());
              }}
              className="flex-1 flex items-center gap-2"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#202938]/50 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={localSearch}
                  onChange={(e) => setLocalSearch(e.target.value)}
                  placeholder="Search SKU, size (22.5), material, or vehicle..."
                  className="w-full pl-9 pr-3 py-2 text-sm border border-[#BFC8D2] rounded-md focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold text-white bg-[#12345A] hover:bg-[#2878B9] rounded-md cursor-pointer whitespace-nowrap"
              >
                Apply
              </button>
            </form>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#12345A] border border-[#BFC8D2] rounded-md cursor-pointer"
              >
                <Filter className="w-3.5 h-3.5" />
                Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
              </button>

              <select
                value={sortBy}
                onChange={(e) => updateParam('sort', e.target.value)}
                aria-label="Sort products"
                className="border border-[#BFC8D2] rounded-md px-3 py-2 text-xs font-medium text-[#12345A] bg-white focus:outline-none focus:ring-2 focus:ring-[#2878B9]"
              >
                <option value="featured">Featured First</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="newest">Newest Products</option>
              </select>
            </div>
          </div>

          <div className="text-xs text-[#202938]/70">
            Showing <span className="font-mono-num font-semibold text-[#12345A]">{products.length}</span> product{products.length === 1 ? '' : 's'}
          </div>

          {error && (
            <div className="p-4 bg-red-50 border border-[#E53935]/40 text-sm text-[#E53935] rounded-md">
              {error}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-96 bg-white border border-[#BFC8D2]/50 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white border border-[#BFC8D2]/70 rounded-lg py-16 px-6 text-center space-y-3">
              <p className="font-display text-2xl font-bold text-[#12345A]">No Matching Wheel Rims Found</p>
              <p className="text-sm text-[#202938]/70">Try adjusting your filters or clearing the search term.</p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-2 px-5 py-2 text-sm font-semibold text-white bg-[#12345A] rounded-md cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filters Modal */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#0B2240]/50" onClick={() => setMobileFiltersOpen(false)} />
          <div className="relative w-full max-w-xs bg-white h-full overflow-y-auto p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-[#12345A]"
              aria-label="Close filters"
            >
              <X className="w-5 h-5" />
            </button>
            {filterPanel}
          </div>
        </div>
      )}
    </div>
  );
}
