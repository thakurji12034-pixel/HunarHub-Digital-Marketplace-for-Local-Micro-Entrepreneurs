import { useEffect, useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Star,
  Calendar,
  Clock,
  CheckCircle2,
  ShoppingBag,
  Wrench,
  ArrowLeft,
} from 'lucide-react';
import { api, resolveImageUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatDate, formatINR } from '../utils/format';
import { LoadingSpinner, ErrorBanner } from '../components/StateViews';

export default function EntrepreneurProfilePage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addItem } = useCart();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Booking form state
  const [selectedService, setSelectedService] = useState(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [scheduledDate, setScheduledDate] = useState(() => {
    const d = new Date(Date.now() + 86400000);
    return d.toISOString().slice(0, 10);
  });
  const [timeSlot, setTimeSlot] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [bookingMsg, setBookingMsg] = useState('');
  const [bookingErr, setBookingErr] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/marketplace/entrepreneurs/${id}`);
      setData(res.data);
      const slots = res.data.entrepreneur?.availability?.slots || ['09:00-12:00'];
      setTimeSlot(slots[0] || '09:00-12:00');
      if (user?.address) setAddress(user.address);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load artisan profile');
    } finally {
      setLoading(false);
    }
  }, [id, user?.address]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const openBookModal = (svc) => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.role !== 'customer') {
      setBookingErr('Switch to a customer account to book a service.');
      return;
    }
    setSelectedService(svc);
    setBookingErr('');
    setBookingMsg('');
    setBookingOpen(true);
  };

  const handleBookSubmit = async (e) => {
    e.preventDefault();
    setBookingErr('');
    setBookingMsg('');
    if (description.trim().length < 5) {
      setBookingErr('Please describe what you need done (at least 5 characters).');
      return;
    }
    if (address.trim().length < 5) {
      setBookingErr('Please enter your complete service address.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/requests', {
        entrepreneurId: id,
        serviceId: selectedService?._id,
        serviceTitle: selectedService?.title,
        scheduledDate,
        timeSlot,
        description: description.trim(),
        address: address.trim(),
        city: user?.city || data?.entrepreneur?.city || '',
      });
      setBookingMsg('Service request sent! Pay on service after completion.');
      setDescription('');
      await loadProfile();
      setTimeout(() => setBookingOpen(false), 1200);
    } catch (err) {
      setBookingErr(err.response?.data?.message || 'Failed to place booking');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading artisan profile..." />;
  if (error || !data) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 space-y-4">
        <ErrorBanner message={error || 'Artisan not found'} onRetry={loadProfile} />
        <Link to="/browse" className="inline-flex items-center gap-2 text-sm font-bold text-[#C2410C]">
          <ArrowLeft className="w-4 h-4" /> Back to Browse
        </Link>
      </div>
    );
  }

  const { entrepreneur: ent, services, products, reviews, bookedSlots } = data;
  const bookedSet = new Set(
    (bookedSlots || []).map((b) => `${b.scheduledDate}__${b.timeSlot}`)
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      <Link to="/browse" className="inline-flex items-center gap-2 text-sm font-bold text-[#C2410C] hover:underline">
        <ArrowLeft className="w-4 h-4" /> Back to Artisans
      </Link>

      {/* Hero Profile Card */}
      <div className="card-craft p-6 sm:p-8 flex flex-col lg:flex-row gap-6 justify-between items-start">
        <div className="flex flex-col sm:flex-row gap-5 items-start">
          <img
            src={resolveImageUrl(ent.photoUrl)}
            alt={ent.businessName}
            className="w-24 h-24 rounded-2xl object-cover border-2 border-amber-200 bg-amber-50 shrink-0"
          />
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-amber-100 text-[#9A3412] text-xs font-bold uppercase">
                {ent.categoryName}
              </span>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-100 text-[#14532D] text-xs font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" /> Verified Entrepreneur
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-stone-900">
              {ent.businessName}
            </h1>
            <p className="text-sm font-medium text-stone-700">
              By {ent.user?.name} · {ent.experienceYears} years experience
            </p>
            <div className="flex flex-wrap items-center gap-4 text-sm text-stone-600">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-4 h-4 text-[#C2410C]" /> {ent.location} ({ent.city}, {ent.state})
              </span>
              <span className="inline-flex items-center gap-1 font-bold text-amber-700">
                <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                {ent.ratingAvg || 'New'} ({ent.ratingCount} reviews)
              </span>
            </div>
            <p className="text-sm text-stone-600 max-w-2xl pt-1">{ent.bio}</p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {(ent.skills || []).map((s) => (
                <span key={s} className="text-xs px-2.5 py-1 rounded-lg bg-stone-100 text-stone-700 font-semibold">
                  {s}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Availability Box */}
        <div className="w-full lg:w-80 rounded-2xl bg-amber-50/70 border border-amber-200 p-5 space-y-3 shrink-0">
          <div className="font-bold text-sm text-[#7C2D12] flex items-center gap-2">
            <Calendar className="w-4 h-4" /> Weekly Availability
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(ent.availability?.days || []).map((d) => (
              <span key={d} className="px-2 py-0.5 rounded-md bg-white border border-amber-200 text-xs font-bold text-stone-700">
                {d}
              </span>
            ))}
          </div>
          <div className="text-xs text-stone-600 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#C2410C]" />
            Slots: {(ent.availability?.slots || []).join(', ')}
          </div>
          <button
            type="button"
            disabled={!ent.availability?.isAvailable}
            onClick={() => openBookModal(services[0] || null)}
            className="w-full py-3 rounded-xl bg-[#14532D] text-white font-bold text-sm hover:bg-[#166534] disabled:opacity-50 cursor-pointer"
          >
            {ent.availability?.isAvailable ? 'Request Custom Service' : 'Currently Unavailable'}
          </button>
        </div>
      </div>

      {/* Services Listed */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-stone-900 flex items-center gap-2">
          <Wrench className="w-5 h-5 text-[#C2410C]" /> Services Offered ({services.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {services.map((svc) => (
            <div key={svc._id} className="card-craft p-5 flex items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-stone-900">{svc.title}</h3>
                <p className="text-xs text-stone-600 mt-1">{svc.description}</p>
                <div className="text-xs text-stone-500 mt-2">Est. duration: {svc.estimatedDuration}</div>
              </div>
              <div className="text-right shrink-0 space-y-2">
                <div className="font-extrabold text-xl text-[#14532D]">{formatINR(svc.price)}</div>
                <button
                  type="button"
                  onClick={() => openBookModal(svc)}
                  className="px-4 py-2 rounded-xl bg-[#C2410C] text-white text-xs font-bold hover:bg-[#9A3412] cursor-pointer"
                >
                  Book Service
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Product Gallery */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-stone-900 flex items-center gap-2">
          <ShoppingBag className="w-5 h-5 text-[#C2410C]" /> Handmade Products ({products.length})
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((prod) => (
            <div key={prod._id} className="card-craft overflow-hidden flex flex-col justify-between">
              <Link to={`/products/${prod._id}`} className="bg-amber-50/40 block">
                <img
                  src={resolveImageUrl(prod.images?.[0])}
                  alt={prod.name}
                  loading="lazy"
                  className="w-full h-44 object-contain p-2"
                />
              </Link>
              <div className="p-5 space-y-3">
                <Link to={`/products/${prod._id}`} className="font-bold text-stone-900 hover:text-[#C2410C] block">
                  {prod.name}
                </Link>
                <p className="text-xs text-stone-600 line-clamp-2">{prod.description}</p>
                <div className="flex items-center justify-between pt-2 border-t border-stone-100">
                  <div>
                    <div className="font-extrabold text-lg text-[#14532D]">{formatINR(prod.price)}</div>
                    <div className="text-[11px] text-stone-500">
                      {prod.stock > 0 ? `${prod.stock} left` : 'Out of stock'}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={prod.stock <= 0}
                    onClick={() => addItem({ ...prod, entrepreneur: ent }, 1)}
                    className="px-4 py-2 rounded-xl bg-[#C2410C] text-white text-xs font-bold hover:bg-[#9A3412] disabled:opacity-40 cursor-pointer"
                  >
                    Add to Cart
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Customer Reviews */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-stone-900">
          Verified Customer Reviews ({reviews.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews.map((rev) => (
            <div key={rev._id} className="card-craft p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-stone-900">{rev.customer?.name || 'Customer'}</span>
                <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" /> {rev.rating}/5
                </span>
              </div>
              <p className="text-sm text-stone-700">{rev.comment}</p>
              <div className="text-xs text-stone-400">
                {rev.customer?.city} · {formatDate(rev.createdAt)}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Booking Modal */}
      {bookingOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-stone-900">
                Request Service — {ent.businessName}
              </h3>
              <button
                type="button"
                onClick={() => setBookingOpen(false)}
                className="text-sm text-stone-500 hover:text-stone-800"
              >
                Close ✕
              </button>
            </div>

            {selectedService && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex justify-between text-sm">
                <span className="font-semibold">{selectedService.title}</span>
                <span className="font-bold text-[#14532D]">{formatINR(selectedService.price)} (Pay on Service)</span>
              </div>
            )}

            {bookingErr && <ErrorBanner message={bookingErr} />}
            {bookingMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold">
                {bookingMsg}
              </div>
            )}

            <form onSubmit={handleBookSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">Preferred Date</label>
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().slice(0, 10)}
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">Time Slot</label>
                  <select
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
                  >
                    {(ent.availability?.slots || ['09:00-12:00', '12:00-15:00', '15:00-18:00']).map((slot) => {
                      const taken = bookedSet.has(`${scheduledDate}__${slot}`);
                      return (
                        <option key={slot} value={slot} disabled={taken}>
                          {slot} {taken ? '(Already Booked)' : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">Requirement Details</label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the repair, size, pottery quantity, or tailoring work needed..."
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">Service Address</label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House no., street, landmark, city"
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-[#C2410C] text-white font-bold text-sm hover:bg-[#9A3412] disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Sending Request...' : 'Confirm Service Request'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
