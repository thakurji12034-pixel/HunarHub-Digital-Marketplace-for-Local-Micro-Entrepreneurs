import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  MapPin,
  Star,
  ShieldCheck,
  ShoppingBag,
  Footprints,
  Scissors,
  Palette,
  Store,
  Sparkles,
} from 'lucide-react';
import { api, resolveImageUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatINR } from '../utils/format';
import { CardSkeletonGrid, ErrorBanner } from '../components/StateViews';

const ICON_MAP = {
  footprints: Footprints,
  scissors: Scissors,
  palette: Palette,
  store: Store,
  vase: Sparkles,
};

export default function HomePage() {
  const { t, lang } = useAuth();
  const { addItem } = useCart();
  const [categories, setCategories] = useState([]);
  const [entrepreneurs, setEntrepreneurs] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addedId, setAddedId] = useState('');

  const loadHome = async () => {
    setLoading(true);
    setError('');
    try {
      const [cRes, eRes, pRes] = await Promise.all([
        api.get('/marketplace/categories'),
        api.get('/marketplace/entrepreneurs?sort=rating&limit=6'),
        api.get('/marketplace/products?limit=6'),
      ]);
      setCategories(cRes.data.categories || []);
      setEntrepreneurs(eRes.data.entrepreneurs || []);
      setProducts(pRes.data.products || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load marketplace highlights');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHome();
  }, []);

  return (
    <div className="space-y-14 pb-10">
      {/* Hero */}
      <section className="bg-earthy-hero text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 text-amber-100 text-xs font-bold tracking-wide">
              <ShieldCheck className="w-4 h-4 text-amber-300" />
              {t.codBadge}
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold leading-tight">
              {t.heroTitle}
            </h1>
            <p className="text-amber-50/90 text-base sm:text-lg leading-relaxed max-w-2xl">
              {t.heroSub}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/browse"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-amber-400 text-stone-950 font-bold text-base hover:bg-amber-300 transition shadow-md"
              >
                {t.exploreArtisans} <ArrowRight className="w-5 h-5" />
              </Link>
              <Link
                to="/products"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/15 border border-white/30 text-white font-bold text-base hover:bg-white/25 transition"
              >
                <ShoppingBag className="w-5 h-5" /> {t.shopHandmade}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            {[
              { label: 'Verified Artisans', value: '20+', sub: 'Across Indian Cities' },
              { label: 'Craft Categories', value: '5', sub: 'Cobbler, Kumhar, Tailor...' },
              { label: 'Handmade Goods', value: '40+', sub: 'Direct Workshop Pricing' },
              { label: 'Platform Fees', value: '₹0', sub: '100% Direct to Makers' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl bg-white/12 border border-white/20 p-5 backdrop-blur-sm"
              >
                <div className="text-3xl font-extrabold text-amber-300">{stat.value}</div>
                <div className="font-bold text-sm mt-1">{stat.label}</div>
                <div className="text-xs text-amber-100/80 mt-0.5">{stat.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-14">
        <ErrorBanner message={error} onRetry={loadHome} />

        {/* Categories */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900">
              {t.categoriesTitle}
            </h2>
            <Link to="/browse" className="text-sm font-bold text-[#C2410C] hover:underline">
              View All →
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {categories.map((cat) => {
              const Icon = ICON_MAP[cat.icon] || Sparkles;
              return (
                <Link
                  key={cat._id}
                  to={`/browse?category=${cat.slug}`}
                  className="card-craft p-5 hover:border-[#C2410C] hover:-translate-y-0.5 transition flex flex-col gap-2.5"
                >
                  <div className="w-11 h-11 rounded-xl bg-amber-100 text-[#9A3412] flex items-center justify-center">
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="font-bold text-stone-900">
                    {lang === 'hi' && cat.nameHi ? cat.nameHi : cat.name}
                  </div>
                  <p className="text-xs text-stone-600 line-clamp-2">{cat.description}</p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Featured Artisans */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900">
              {t.featuredArtisans}
            </h2>
            <Link to="/browse" className="text-sm font-bold text-[#C2410C] hover:underline">
              Browse All Artisans →
            </Link>
          </div>

          {loading ? (
            <CardSkeletonGrid count={6} />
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
                      <span className="inline-block text-[11px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-amber-100 text-[#9A3412]">
                        {ent.categoryName}
                      </span>
                      <h3 className="font-bold text-lg text-stone-900 truncate mt-1">
                        {ent.businessName}
                      </h3>
                      <div className="flex items-center gap-1 text-xs text-stone-600 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-[#C2410C]" />
                        {ent.location}
                      </div>
                    </div>
                  </div>
                  <p className="text-sm text-stone-600 line-clamp-2">{ent.bio}</p>
                  <div className="flex items-center justify-between pt-3 border-t border-stone-100 text-sm">
                    <span className="inline-flex items-center gap-1 font-bold text-amber-700">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                      {ent.ratingAvg || 'New'} ({ent.ratingCount})
                    </span>
                    <span className="font-bold text-[#14532D]">
                      From {formatINR(ent.startingPrice)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Featured Handmade Products */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900">
              {t.featuredProducts}
            </h2>
            <Link to="/products" className="text-sm font-bold text-[#C2410C] hover:underline">
              Shop All Handmade Goods →
            </Link>
          </div>
          {loading ? (
            <CardSkeletonGrid count={6} />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((prod) => (
                <div key={prod._id} className="card-craft overflow-hidden flex flex-col justify-between">
                  <Link to={`/products/${prod._id}`} className="block bg-amber-50/40">
                    <img
                      src={resolveImageUrl(prod.images?.[0])}
                      alt={prod.name}
                      loading="lazy"
                      className="w-full h-48 object-contain p-2"
                    />
                  </Link>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold text-[#C2410C]">
                        {prod.entrepreneur?.businessName} · {prod.entrepreneur?.city}
                      </div>
                      <Link
                        to={`/products/${prod._id}`}
                        className="font-bold text-base text-stone-900 hover:text-[#C2410C] block mt-1"
                      >
                        {prod.name}
                      </Link>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-stone-100">
                      <div>
                        <div className="font-extrabold text-lg text-[#14532D]">
                          {formatINR(prod.price)}
                        </div>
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
                        className="px-4 py-2 rounded-xl bg-[#C2410C] text-white text-xs font-bold hover:bg-[#9A3412] disabled:opacity-40 cursor-pointer"
                      >
                        {addedId === prod._id ? 'Added ✓' : t.addToCart}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
