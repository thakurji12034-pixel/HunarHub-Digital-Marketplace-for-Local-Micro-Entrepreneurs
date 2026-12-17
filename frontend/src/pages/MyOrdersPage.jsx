import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { api, resolveImageUrl } from '../api/client';
import { formatDate, formatINR, STATUS_COLORS } from '../utils/format';
import { LoadingSpinner, EmptyState, ErrorBanner } from '../components/StateViews';

export default function MyOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reviewTarget, setReviewTarget] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [msg, setMsg] = useState('');

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/orders/mine');
      setOrders(res.data.orders || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const cancelOrder = async (orderId) => {
    try {
      await api.patch(`/orders/${orderId}/status`, { status: 'cancelled' });
      loadOrders();
    } catch (err) {
      setError(err.response?.data?.message || 'Cannot cancel order');
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    try {
      await api.post('/reviews', {
        entrepreneurId: reviewTarget.entrepreneurId,
        targetType: 'order',
        orderId: reviewTarget.orderId,
        rating: Number(rating),
        comment,
      });
      setMsg('Review submitted! Thank you for supporting local artisans.');
      setReviewTarget(null);
      setComment('');
      loadOrders();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not submit review');
    }
  };

  if (loading) return <LoadingSpinner label="Loading your orders..." />;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-bold text-stone-900">My Handmade Orders</h1>
        <Link to="/products" className="text-sm font-bold text-[#C2410C] hover:underline">
          Shop More →
        </Link>
      </div>

      <ErrorBanner message={error} onRetry={loadOrders} />
      {msg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold">
          {msg}
        </div>
      )}

      {orders.length === 0 ? (
        <EmptyState
          title="No orders yet"
          subtitle="Support local artisans by ordering handcrafted goods with Cash on Delivery."
          action={
            <Link to="/products" className="px-4 py-2 rounded-xl bg-[#C2410C] text-white text-sm font-bold">
              Explore Products
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => {
            const firstEnt = ord.items?.[0]?.entrepreneur;
            const entId = typeof firstEnt === 'object' ? firstEnt?._id : firstEnt;
            return (
              <div key={ord._id} className="card-craft p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-100">
                  <div>
                    <div className="font-extrabold text-stone-900">{ord.orderNumber}</div>
                    <div className="text-xs text-stone-500">
                      Placed on {formatDate(ord.createdAt)} · {ord.paymentMethod} · {ord.city}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`px-3 py-1 rounded-full border text-xs font-bold uppercase ${STATUS_COLORS[ord.status] || ''}`}>
                      {ord.status}
                    </span>
                    <span className="font-extrabold text-lg text-[#14532D]">{formatINR(ord.totalAmount)}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  {ord.items.map((it, idx) => (
                    <div key={idx} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-3">
                        <img
                          src={resolveImageUrl(it.imageUrl)}
                          alt={it.name}
                          className="w-12 h-12 rounded-lg object-contain bg-amber-50 p-1"
                        />
                        <div>
                          <div className="font-semibold text-stone-900">{it.name}</div>
                          <div className="text-xs text-stone-500">
                            Qty: {it.quantity} × {formatINR(it.price)}
                          </div>
                        </div>
                      </div>
                      <span className="font-bold text-stone-800">{formatINR(it.price * it.quantity)}</span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-100 text-xs text-stone-600">
                  <span>Deliver to: {ord.shippingAddress}</span>
                  <div className="flex gap-2">
                    {ord.status === 'placed' && (
                      <button
                        type="button"
                        onClick={() => cancelOrder(ord._id)}
                        className="px-3 py-1.5 rounded-lg border border-rose-300 text-rose-700 font-bold hover:bg-rose-50 cursor-pointer"
                      >
                        Cancel Order
                      </button>
                    )}
                    {ord.status === 'delivered' && !ord.reviewed && entId && (
                      <button
                        type="button"
                        onClick={() => setReviewTarget({ orderId: ord._id, entrepreneurId: entId })}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 text-white font-bold hover:bg-amber-600 cursor-pointer"
                      >
                        <Star className="w-3.5 h-3.5" /> Leave Review
                      </button>
                    )}
                    {ord.reviewed && (
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold">
                        Reviewed ✓
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {reviewTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={submitReview} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="font-display text-xl font-bold">Rate Your Order</h3>
            <div>
              <label className="block text-xs font-bold mb-1">Rating (1-5)</label>
              <select
                value={rating}
                onChange={(e) => setRating(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>{n} Stars</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Review Comment</label>
              <textarea
                rows={3}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share quality & craftsmanship feedback..."
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="px-4 py-2 rounded-xl border border-stone-300 text-sm font-semibold"
              >
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#C2410C] text-white text-sm font-bold">
                Submit Review
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
