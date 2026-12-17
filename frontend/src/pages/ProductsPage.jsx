import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, ShoppingBag } from 'lucide-react';
import { api, resolveImageUrl } from '../api/client';
import { useCart } from '../context/CartContext';
import { formatINR } from '../utils/format';
import { CardSkeletonGrid, EmptyState, ErrorBanner } from '../components/StateViews';

export default function ProductsPage() {
  const { addItem } = useCart();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('newest');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addedId, setAddedId] = useState('');

  useEffect(() => {
    api.get('/marketplace/categories').then((r) => setCategories(r.data.categories || [])).catch(() => {});
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page: String(page), limit: '12', sort });
      if (q.trim()) params.set('q', q.trim());
      if (category !== 'all') params.set('category', category);
      if (inStockOnly) params.set('inStock', 'true');
      const res = await api.get(`/marketplace/products?${params.toString()}`);
      setProducts(res.data.products || []);
      setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load products');
    } finally {
      setLoading(false);
    }
  }, [q, category, sort, inStockOnly, page]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-stone-900">Handmade Product Marketplace</h1>
          <p className="text-sm text-stone-600 mt-1">
            Buy authentic local products directly from makers with Cash on Delivery
          </p>
        </div>
        <span className="text-sm font-semibold text-[#14532D]">{pagination.total} items available</span>
      </div>

      <div className="card-craft p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search matka, mojri, Madhubani..."
            className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-stone-300 text-sm"
          />
        </div>
        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2.5 rounded-xl border border-stone-300 bg-white text-sm"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c.slug}>{c.name}</option>
          ))}
        </select>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-stone-300 bg-white text-sm"
        >
          <option value="newest">Newest Arrivals</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
        <label className="inline-flex items-center gap-2 text-sm font-medium text-stone-700 px-2 cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="rounded accent-[#C2410C]"
          />
          In Stock Only
        </label>
      </div>

      <ErrorBanner message={error} onRetry={loadProducts} />

      {loading ? (
        <CardSkeletonGrid count={6} />
      ) : products.length === 0 ? (
        <EmptyState title="No products match your filters" subtitle="Try resetting your search query or category." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {products.map((prod) => (
            <div key={prod._id} className="card-craft overflow-hidden flex flex-col justify-between">
              <Link to={`/products/${prod._id}`} className="block bg-amber-50/40">
                <img
                  src={resolveImageUrl(prod.images?.[0])}
                  alt={prod.name}
                  loading="lazy"
                  className="w-full h-44 object-contain p-2"
                />
              </Link>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="text-[11px] font-bold text-[#C2410C] truncate">
                    {prod.entrepreneur?.businessName} · {prod.entrepreneur?.city}
                  </div>
                  <Link to={`/products/${prod._id}`} className="font-bold text-stone-900 hover:text-[#C2410C] block mt-1 line-clamp-2">
                    {prod.name}
                  </Link>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-stone-100">
                  <div>
                    <div className="font-extrabold text-lg text-[#14532D]">{formatINR(prod.price)}</div>
                    <div className="text-[11px] text-stone-500">
                      {prod.stock > 0 ? `${prod.stock} in stock` : 'Out of stock'}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={prod.stock <= 0}
                    onClick={() => {
                      addItem(prod, 1);
                      setAddedId(prod._id);
                      setTimeout(() => setAddedId(''), 1200);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#C2410C] text-white text-xs font-bold hover:bg-[#9A3412] disabled:opacity-40 cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    {addedId === prod._id ? 'Added' : 'Add'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex justify-center gap-3 pt-4">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="px-4 py-2 rounded-xl border border-stone-300 bg-white text-sm font-semibold disabled:opacity-40"
          >
            Previous
          </button>
          <span className="py-2 text-sm font-semibold">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            type="button"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="px-4 py-2 rounded-xl border border-stone-300 bg-white text-sm font-semibold disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
