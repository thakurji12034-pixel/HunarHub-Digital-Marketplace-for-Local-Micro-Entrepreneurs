import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, ShoppingBag, ShieldCheck } from 'lucide-react';
import { api, resolveImageUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatINR } from '../utils/format';
import { EmptyState, ErrorBanner } from '../components/StateViews';

export default function CartCheckoutPage() {
  const { user, fetchNotifications } = useAuth();
  const { items, updateQty, removeItem, clearCart, totalAmount } = useCart();
  const navigate = useNavigate();

  const [shippingAddress, setShippingAddress] = useState(user?.address || '');
  const [city, setCity] = useState(user?.city || '');
  const [phone, setPhone] = useState(user?.phone || '');

  useEffect(() => {
    if (user) {
      setShippingAddress((prev) => prev || user.address || '');
      setCity((prev) => prev || user.city || '');
      setPhone((prev) => prev || user.phone || '');
    }
  }, [user]);
  const [error, setError] = useState('');
  const [placing, setPlacing] = useState(false);

  const handleCheckout = async (e) => {
    e.preventDefault();
    setError('');
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.role !== 'customer') {
      setError('Please sign in with a customer account to place orders.');
      return;
    }
    setPlacing(true);
    try {
      await api.post('/orders', {
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        shippingAddress: shippingAddress.trim(),
        city: city.trim(),
        phone: phone.trim(),
      });
      clearCart();
      fetchNotifications();
      navigate('/my-orders');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not place order. Check stock availability.');
    } finally {
      setPlacing(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <EmptyState
          title="Your HunarHub cart is empty"
          subtitle="Explore handcrafted pottery, mojris, brassware, and handloom goods from local makers."
          action={
            <Link to="/products" className="inline-block px-5 py-2.5 rounded-xl bg-[#C2410C] text-white font-bold text-sm">
              Browse Handmade Shop
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <h1 className="font-display text-3xl font-bold text-stone-900">Your Cart &amp; COD Checkout</h1>
      <ErrorBanner message={error} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-3">
          {items.map((item) => (
            <div key={item.productId} className="card-craft p-4 flex items-center gap-4">
              <img
                src={resolveImageUrl(item.imageUrl)}
                alt={item.name}
                className="w-20 h-20 rounded-xl object-contain bg-amber-50 p-1 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold text-[#C2410C]">{item.businessName}</div>
                <div className="font-bold text-stone-900 truncate">{item.name}</div>
                <div className="text-sm font-bold text-[#14532D] mt-1">{formatINR(item.price)}</div>
              </div>
              <div className="flex items-center border border-stone-300 rounded-xl bg-white">
                <button
                  type="button"
                  onClick={() => updateQty(item.productId, item.quantity - 1)}
                  className="px-2.5 py-1 font-bold cursor-pointer"
                >
                  -
                </button>
                <span className="px-2.5 text-sm font-bold">{item.quantity}</span>
                <button
                  type="button"
                  onClick={() => updateQty(item.productId, item.quantity + 1)}
                  className="px-2.5 py-1 font-bold cursor-pointer"
                >
                  +
                </button>
              </div>
              <button
                type="button"
                aria-label="Remove item"
                onClick={() => removeItem(item.productId)}
                className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleCheckout} className="lg:col-span-5 card-craft p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-stone-900">Delivery Details</h2>
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Full Delivery Address</label>
            <textarea
              rows={2}
              required
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              placeholder="House no., street, landmark"
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">City</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Phone</label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-stone-200 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-stone-600">Payment Mode</span>
              <span className="font-bold text-[#14532D]">Cash on Delivery (COD)</span>
            </div>
            <div className="flex justify-between text-lg font-extrabold">
              <span>Order Total</span>
              <span className="text-[#14532D]">{formatINR(totalAmount)}</span>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0 text-[#C2410C]" />
            Atomic stock reservation ensures zero overselling.
          </div>

          <button
            type="submit"
            disabled={placing}
            className="w-full py-3 rounded-xl bg-[#14532D] text-white font-bold text-sm hover:bg-[#166534] inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            {placing ? 'Placing COD Order...' : user ? `Place COD Order (${formatINR(totalAmount)})` : 'Sign In to Checkout'}
          </button>
        </form>
      </div>
    </div>
  );
}
