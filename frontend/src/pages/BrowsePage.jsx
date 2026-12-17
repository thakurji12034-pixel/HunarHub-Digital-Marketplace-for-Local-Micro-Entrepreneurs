import { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, MapPin, Star, SlidersHorizontal } from 'lucide-react';
import { api, resolveImageUrl } from '../api/client';
import { formatINR } from '../utils/format';
import { CardSkeletonGrid, EmptyState, ErrorBanner } from '../components/StateViews';

export default function BrowsePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [cities, setCities] = useState([]);
  const [entrepreneurs, setEntrepreneurs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [city, setCity] = useState(searchParams.get('city') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'rating');
  const [page, setPage] = useState(1);

  useEffect(() => {
    api
      .get('/marketplace/categories')
      .then((res) => setCategories(res.data.categories || []))
      .catch(() => {});
  }, []);

  const loadArtisans = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (category && category !== 'all') params.set('category', category);
      if (city) params.set('city', city);
      if (maxPrice) params.set('maxPrice', maxPrice);
      params.set('sort', sort);
      params.set('page', String(page));
      params.set('limit', '9');

      const res = await api.get(`/marketplace/entrepreneurs?${params.toString()}`);
      setEntrepreneurs(res.data.entrepreneurs || []);
      setCities(res.data.cities || []);
      setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load local artisans');
    } finally {
      setLoading(false);
    }
  }, [q, category, city, maxPrice, sort, page]);

  useEffect(() => {
    loadArtisans();
  }, [loadArtisans]);

  const handleCategoryPick = (slug) => {
    setCategory(slug);
    setPage(1);
    const next = new URLSearchParams(searchParams);
    if (slug === 'all') next.delete('category');
    else next.set('category', slug);
    setSearchParams(next);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-stone-900">
            Browse Local Micro-Entrepreneurs
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Verified cobblers, potters, tailors, artisans &amp; local vendors across India
          </p>
        </div>
        <div className="text-sm font-semibold text-[#14532D]">
          {pagination.total} verified artisans found
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => handleCategoryPick('all')}
          className={`px-4 py-2 rounded-full text-sm font-semibold border transition cursor-pointer ${
            category === 'all'
              ? 'bg-[#C2410C] text-white border-[#C2410C]'
              : 'bg-white text-stone-700 border-stone-300 hover:bg-amber-50'
          }`}
        >
          All Categories
        </button>
        {categories.map((cat) => (
          <button
            key={cat._id}
            type="button"
            onClick={() => handleCategoryPick(cat.slug)}
            className={`px-4 py-2 rounded-full text-sm font-semibold border transition cursor-pointer ${
              category === cat.slug
                ? 'bg-[#C2410C] text-white border-[#C2410C]'
                : 'bg-white text-stone-700 border-stone-300 hover:bg-amber-50'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="card-craft p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="lg:col-span-2 relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search skill, artisan, craft (e.g. Madhubani, leather)"
            className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-[#C2410C]"
          />
        </div>

        <select
          value={city}
          onChange={(e) => {
            setCity(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2.5 rounded-xl border border-stone-300 bg-white text-sm"
        >
          <option value="">All Cities</option>
          {cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={maxPrice}
          onChange={(e) => {
            setMaxPrice(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2.5 rounded-xl border border-stone-300 bg-white text-sm"
        >
          <option value="">Any Starting Price</option>
          <option value="300">Up to ₹300</option>
          <option value="600">Up to ₹600</option>
          <option value="1000">Up to ₹1,000</option>
        </select>

        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-stone-500 shrink-0" />
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-stone-300 bg-white text-sm"
          >
            <option value="rating">Top Rated</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="experience">Most Experienced</option>
          </select>
        </div>
      </div>

      <ErrorBanner message={error} onRetry={loadArtisans} />

      {loading ? (
        <CardSkeletonGrid count={6} />
      ) : entrepreneurs.length === 0 ? (
        <EmptyState
          title="No matching artisans found"
          subtitle="Try clearing your city or price filters to discover skilled workers nearby."
          action={
            <button
              type="button"
              onClick={() => {
                setQ('');
                setCategory('all');
                setCity('');
                setMaxPrice('');
                setPage(1);
              }}
              className="px-4 py-2 rounded-xl bg-[#C2410C] text-white text-sm font-bold"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {entrepreneurs.map((ent) => (
            <Link
              key={ent._id}
              to={`/entrepreneurs/${ent._id}`}
              className="card-craft p-5 hover:border-[#C2410C] transition flex flex-col justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                <img
                  src={resolveImageUrl(ent.photoUrl)}
                  alt={ent.businessName}
                  loading="lazy"
                  className="w-16 h-16 rounded-2xl object-cover border border-stone-200 bg-amber-50 shrink-0"
                />
                <div className="min-w-0">
                  <span className="inline-block text-[11px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-[#9A3412]">
                    {ent.categoryName}
                  </span>
                  <h3 className="font-bold text-lg text-stone-900 truncate mt-1">
                    {ent.businessName}
                  </h3>
                  <p className="text-xs text-stone-600 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-[#C2410C]" /> {ent.location}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(ent.skills || []).slice(0, 3).map((sk) => (
                  <span
                    key={sk}
                    className="text-xs px-2.5 py-0.5 rounded-lg bg-stone-100 text-stone-700 font-medium"
                  >
                    {sk}
                  </span>
                ))}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-stone-100 text-sm">
                <span className="inline-flex items-center gap-1 font-bold text-amber-700">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                  {ent.ratingAvg || 'New'} ({ent.ratingCount})
                </span>
                <span className="text-xs text-stone-500">{ent.experienceYears} yrs exp</span>
                <span className="font-bold text-[#14532D]">
                  From {formatINR(ent.startingPrice)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="px-4 py-2 rounded-xl border border-stone-300 bg-white text-sm font-semibold disabled:opacity-40 cursor-pointer"
          >
            Previous
          </button>
          <span className="text-sm font-semibold text-stone-700 px-3">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            type="button"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="px-4 py-2 rounded-xl border border-stone-300 bg-white text-sm font-semibold disabled:opacity-40 cursor-pointer"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
