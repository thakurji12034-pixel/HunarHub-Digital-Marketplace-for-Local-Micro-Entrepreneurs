import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin, Star, ShoppingBag, ShieldCheck } from 'lucide-react';
import { api, resolveImageUrl } from '../api/client';
import { useCart } from '../context/CartContext';
import { formatINR } from '../utils/format';
import { LoadingSpinner, ErrorBanner } from '../components/StateViews';

export default function ProductDetailPage() {
  const { id } = useParams();
  const { addItem } = useCart();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .get(`/marketplace/products/${id}`)
      .then((res) => {
        setProduct(res.data.product);
        setRelated(res.data.related || []);
      })
      .catch((err) => setError(err.response?.data?.message || 'Product not found'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingSpinner label="Loading product..." />;
  if (error || !product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 space-y-4">
        <ErrorBanner message={error || 'Product not found'} />
        <Link to="/products" className="text-sm font-bold text-[#C2410C]">← Back to Products</Link>
      </div>
    );
  }

  const handleBuyNow = () => {
    addItem(product, qty);
    navigate('/cart');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      <Link to="/products" className="inline-flex items-center gap-2 text-sm font-bold text-[#C2410C] hover:underline">
        <ArrowLeft className="w-4 h-4" /> Back to Handmade Shop
      </Link>

      <div className="card-craft p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
        <div className="bg-amber-50/50 rounded-2xl border border-amber-100 p-4">
          <img
            src={resolveImageUrl(product.images?.[0])}
            alt={product.name}
            className="w-full h-80 object-contain"
          />
        </div>

        <div className="space-y-4">
          <Link
            to={`/entrepreneurs/${product.entrepreneur?._id}`}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-100 text-[#9A3412] text-xs font-bold hover:bg-amber-200"
          >
            {product.entrepreneur?.businessName} · <MapPin className="w-3 h-3" /> {product.entrepreneur?.city}
          </Link>
          <h1 className="font-display text-3xl font-bold text-stone-900">{product.name}</h1>
          <div className="flex items-center gap-3 text-sm">
            <span className="inline-flex items-center gap-1 font-bold text-amber-700">
              <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
              {product.entrepreneur?.ratingAvg || 'New'} ({product.entrepreneur?.ratingCount || 0})
            </span>
            <span className="text-stone-400">·</span>
            <span className="font-semibold text-[#14532D]">
              {product.stock > 0 ? `${product.stock} units in stock` : 'Out of Stock'}
            </span>
          </div>

          <div className="text-3xl font-extrabold text-[#14532D]">{formatINR(product.price)}</div>
          <p className="text-sm text-stone-700 leading-relaxed">{product.description}</p>

          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0 text-[#14532D]" />
            Cash on Delivery available · 100% proceeds reach the artisan directly
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="flex items-center border border-stone-300 rounded-xl bg-white">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-3.5 py-2 font-bold text-stone-700 cursor-pointer"
              >
                -
              </button>
              <span className="px-4 font-bold text-sm">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(product.stock || 1, q + 1))}
                className="px-3.5 py-2 font-bold text-stone-700 cursor-pointer"
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={() => addItem(product, qty)}
              className="flex-1 py-3 px-5 rounded-xl border-2 border-[#C2410C] text-[#C2410C] font-bold text-sm hover:bg-amber-50 disabled:opacity-40 cursor-pointer"
            >
              Add to Cart
            </button>
            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={handleBuyNow}
              className="flex-1 py-3 px-5 rounded-xl bg-[#C2410C] text-white font-bold text-sm hover:bg-[#9A3412] inline-flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" /> Buy Now (COD)
            </button>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-stone-900">
            More from {product.entrepreneur?.businessName}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {related.map((item) => (
              <Link key={item._id} to={`/products/${item._id}`} className="card-craft p-4 hover:border-[#C2410C]">
                <img src={resolveImageUrl(item.images?.[0])} alt={item.name} className="w-full h-36 object-contain" />
                <div className="font-bold text-sm text-stone-900 mt-2">{item.name}</div>
                <div className="font-extrabold text-[#14532D] mt-1">{formatINR(item.price)}</div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
