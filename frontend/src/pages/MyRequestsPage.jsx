import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, Star } from 'lucide-react';
import { api } from '../api/client';
import { formatINR, STATUS_COLORS } from '../utils/format';
import { LoadingSpinner, EmptyState, ErrorBanner } from '../components/StateViews';

export default function MyRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reviewTarget, setReviewTarget] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [msg, setMsg] = useState('');

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/requests/mine');
      setRequests(res.data.requests || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load service bookings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const cancelRequest = async (id) => {
    try {
      await api.patch(`/requests/${id}/status`, { status: 'cancelled' });
      loadRequests();
    } catch (err) {
      setError(err.response?.data?.message || 'Cannot cancel service request');
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    try {
      await api.post('/reviews', {
        entrepreneurId: reviewTarget.entrepreneurId,
        targetType: 'service',
        serviceRequestId: reviewTarget.requestId,
        rating: Number(rating),
        comment,
      });
      setMsg('Service review submitted! Thank you.');
      setReviewTarget(null);
      setComment('');
      loadRequests();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not submit review');
    }
  };

  if (loading) return <LoadingSpinner label="Loading your service bookings..." />;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-bold text-stone-900">My Service Bookings</h1>
        <Link to="/browse" className="text-sm font-bold text-[#C2410C] hover:underline">
          Book Another Artisan →
        </Link>
      </div>

      <ErrorBanner message={error} onRetry={loadRequests} />
      {msg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold">
          {msg}
        </div>
      )}

      {requests.length === 0 ? (
        <EmptyState
          title="No service bookings yet"
          subtitle="Find skilled cobblers, tailors, potters, or artisans in your city."
          action={
            <Link to="/browse" className="px-4 py-2 rounded-xl bg-[#C2410C] text-white text-sm font-bold">
              Find Local Artisans
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {requests.map((r) => (
            <div key={r._id} className="card-craft p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-lg text-stone-900">{r.serviceTitle}</h3>
                  <div className="text-xs font-semibold text-[#C2410C]">
                    {r.entrepreneur?.businessName} · {r.entrepreneur?.categoryName}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`px-3 py-1 rounded-full border text-xs font-bold uppercase ${STATUS_COLORS[r.status] || ''}`}>
                    {r.status.replace('_', ' ')}
                  </span>
                  <span className="font-extrabold text-lg text-[#14532D]">{formatINR(r.agreedPrice)}</span>
                </div>
              </div>

              <p className="text-sm text-stone-700">{r.description}</p>

              <div className="flex flex-wrap gap-4 text-xs text-stone-600 pt-2 border-t border-stone-100">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#C2410C]" /> {r.scheduledDate}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#C2410C]" /> {r.timeSlot}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#C2410C]" /> {r.address}
                </span>
              </div>

              <div className="flex justify-end gap-2">
                {['pending', 'accepted'].includes(r.status) && (
                  <button
                    type="button"
                    onClick={() => cancelRequest(r._id)}
                    className="px-3 py-1.5 rounded-lg border border-rose-300 text-rose-700 text-xs font-bold hover:bg-rose-50 cursor-pointer"
                  >
                    Cancel Booking
                  </button>
                )}
                {r.status === 'completed' && !r.reviewed && r.entrepreneur?._id && (
                  <button
                    type="button"
                    onClick={() =>
                      setReviewTarget({ requestId: r._id, entrepreneurId: r.entrepreneur._id })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 text-white text-xs font-bold hover:bg-amber-600 cursor-pointer"
                  >
                    <Star className="w-3.5 h-3.5" /> Leave Review
                  </button>
                )}
                {r.reviewed && (
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold">
                    Reviewed ✓
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {reviewTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={submitReview} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="font-display text-xl font-bold">Rate Completed Service</h3>
            <div>
              <label className="block text-xs font-bold mb-1">Rating</label>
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
              <label className="block text-xs font-bold mb-1">Feedback</label>
              <textarea
                rows={3}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="How was the artisan's service?"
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
