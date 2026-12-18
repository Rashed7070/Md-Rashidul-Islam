import { useMemo, useState, useEffect } from 'react';
import { Filter, Search, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { TrackCard } from '../components/TrackCard';

const PAGE_SIZE = 8;

export function StorePage() {
  const { products, categories, searchQuery, setSearchQuery } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedArtist, setSelectedArtist] = useState<string>('all');
  const [maxPrice, setMaxPrice] = useState<number>(25);
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'rating'>('featured');
  const [page, setPage] = useState<number>(1);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const cat = params.get('category');
    const artist = params.get('artist');
    if (cat) setSelectedCategory(cat);
    if (artist) setSelectedArtist(artist);
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'all') {
        const catSlug = categories.find((c) => c.id === p.categoryId)?.slug || p.categoryName.toLowerCase().replace(/\s+/g, '-');
        if (catSlug !== selectedCategory && p.categoryName.toLowerCase() !== selectedCategory) return false;
      }
      if (selectedArtist !== 'all' && p.artistSlug !== selectedArtist) return false;
      if (p.price > maxPrice) return false;
      if (q) {
        const hay = `${p.title} ${p.artistName} ${p.categoryName} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === 'rating') return [...list].sort((a, b) => (b.rating || 0) - (a.rating || 0));
    return [...list].sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)));
  }, [categories, maxPrice, products, searchQuery, selectedArtist, selectedCategory, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const resetFilters = () => {
    setSelectedCategory('all');
    setSelectedArtist('all');
    setMaxPrice(25);
    setSortBy('featured');
    setSearchQuery('');
    setPage(1);
  };

  return (
    <div className="max-w-[1380px] mx-auto px-4 lg:px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-3xl text-white">Music Store</h1>
          <p className="text-sm text-slate-400 mt-1">
            Showing <span className="text-white tabular-nums">{filtered.length}</span> studio-mastered tracks with instant 30-second previews.
          </p>
        </div>
        {(selectedCategory !== 'all' || selectedArtist !== 'all' || searchQuery || maxPrice < 25) && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-purple-300 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
            <span>Clear filters</span>
          </button>
        )}
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-2xl bg-[#121220] border border-white/[0.08] p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        <div className="md:col-span-4 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search tracks, artists, genres..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#19192b] border border-white/10 text-sm text-white focus:outline-none focus:border-[#8B3DFF]"
          />
        </div>

        <div className="md:col-span-3 flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400 shrink-0" />
          <select
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by category"
            className="w-full px-3 py-2.5 rounded-xl bg-[#19192b] border border-white/10 text-sm text-white focus:outline-none focus:border-[#8B3DFF]"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3 flex flex-col gap-1">
          <div className="flex justify-between text-xs text-slate-400">
            <span>Max Price</span>
            <span className="text-white font-semibold tabular-nums">${maxPrice}</span>
          </div>
          <input
            type="range"
            min={5}
            max={25}
            step={1}
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(Number(e.target.value));
              setPage(1);
            }}
            className="w-full accent-[#8B3DFF]"
          />
        </div>

        <div className="md:col-span-2">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label="Sort tracks"
            className="w-full px-3 py-2.5 rounded-xl bg-[#19192b] border border-white/10 text-sm text-white focus:outline-none focus:border-[#8B3DFF]"
          >
            <option value="featured">Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
          </select>
        </div>
      </div>

      {/* Results Grid */}
      {pageItems.length === 0 ? (
        <div className="rounded-2xl bg-[#121220] border border-white/[0.08] py-16 text-center space-y-3">
          <p className="text-lg font-semibold text-white">No tracks matched your filters</p>
          <p className="text-sm text-slate-400">Try widening your price range or clearing your search query.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-5 py-2.5 rounded-full mw-purple-btn text-white text-sm font-semibold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {pageItems.map((product) => (
            <TrackCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-4 py-2 rounded-lg bg-[#151524] border border-white/10 text-sm text-white disabled:opacity-40 hover:bg-white/10"
          >
            Previous
          </button>
          {Array.from({ length: totalPages }).map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setPage(i + 1)}
              className={`w-9 h-9 rounded-lg text-sm font-semibold tabular-nums ${
                safePage === i + 1
                  ? 'bg-[#7C3AED] text-white'
                  : 'bg-[#151524] border border-white/10 text-slate-300 hover:text-white'
              }`}
            >
              {i + 1}
            </button>
          ))}
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-4 py-2 rounded-lg bg-[#151524] border border-white/10 text-sm text-white disabled:opacity-40 hover:bg-white/10"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
