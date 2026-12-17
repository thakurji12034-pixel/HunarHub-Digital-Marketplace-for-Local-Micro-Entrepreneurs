import { useEffect, useState, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts';
import {
  LayoutDashboard,
  UserCog,
  Wrench,
  Package,
  ClipboardList,
  CalendarClock,
  Upload,
  Trash2,
  Edit3,
  Clock3,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { api, resolveImageUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { compressImageFile } from '../utils/imageCompress';
import { formatDate, formatINR, STATUS_COLORS } from '../utils/format';
import { LoadingSpinner, ErrorBanner } from '../components/StateViews';

const ALL_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const ALL_SLOTS = ['09:00-12:00', '12:00-15:00', '15:00-18:00', '18:00-20:00'];

const TABS = [
  { key: 'overview', path: '/entrepreneur', label: 'Overview & Earnings', icon: LayoutDashboard },
  { key: 'profile', path: '/entrepreneur/profile', label: 'My Profile', icon: UserCog },
  { key: 'services', path: '/entrepreneur/services', label: 'My Services', icon: Wrench },
  { key: 'products', path: '/entrepreneur/products', label: 'My Products', icon: Package },
  { key: 'requests', path: '/entrepreneur/requests', label: 'Requests & Orders', icon: ClipboardList },
  { key: 'availability', path: '/entrepreneur/availability', label: 'Availability', icon: CalendarClock },
];

export default function EntrepreneurDashboardPage() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { fetchNotifications } = useAuth();

  const activeTab =
    TABS.find((t) => t.path !== '/entrepreneur' && pathname.startsWith(t.path))?.key || 'overview';

  const [dash, setDash] = useState(null);
  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [products, setProducts] = useState([]);
  const [requests, setRequests] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  // Forms state
  const [profileForm, setProfileForm] = useState({
    businessName: '',
    categorySlug: 'potter-kumhar',
    skillsText: '',
    experienceYears: 1,
    city: '',
    state: 'India',
    location: '',
    bio: '',
    photoUrl: '',
  });
  const [svcForm, setSvcForm] = useState({ id: '', title: '', description: '', price: '', estimatedDuration: '1-2 hours' });
  const [prodForm, setProdForm] = useState({ id: '', name: '', description: '', price: '', stock: 1, imageUrl: '' });
  const [availForm, setAvailForm] = useState({ days: [], slots: [], isAvailable: true });
  const [uploading, setUploading] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dRes, cRes, sRes, pRes, rRes, oRes] = await Promise.all([
        api.get('/entrepreneur/dashboard'),
        api.get('/marketplace/categories'),
        api.get('/entrepreneur/services'),
        api.get('/entrepreneur/products'),
        api.get('/entrepreneur/requests'),
        api.get('/entrepreneur/orders'),
      ]);
      const ent = dRes.data.entrepreneur;
      setDash(dRes.data);
      setCategories(cRes.data.categories || []);
      setServices(sRes.data.services || []);
      setProducts(pRes.data.products || []);
      setRequests(rRes.data.requests || []);
      setOrders(oRes.data.orders || []);

      if (ent) {
        setProfileForm({
          businessName: ent.businessName || '',
          categorySlug: ent.categorySlug || 'potter-kumhar',
          skillsText: (ent.skills || []).join(', '),
          experienceYears: ent.experienceYears || 1,
          city: ent.city || '',
          state: ent.state || 'India',
          location: ent.location || '',
          bio: ent.bio || '',
          photoUrl: ent.photoUrl || '',
        });
        setAvailForm({
          days: ent.availability?.days || ALL_DAYS.slice(0, 6),
          slots: ent.availability?.slots || ALL_SLOTS.slice(0, 3),
          isAvailable: ent.availability?.isAvailable ?? true,
        });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load artisan dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const notifyOk = (text) => {
    setMsg(text);
    setError('');
    setTimeout(() => setMsg(''), 3500);
  };

  const handleUploadImage = async (file, onSuccess) => {
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const compressed = await compressImageFile(file);
      const fd = new FormData();
      fd.append('image', compressed);
      const res = await api.post('/images/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      onSuccess(res.data.image.url);
      notifyOk(`Image uploaded (${Math.round(res.data.image.size / 1024)} KB)`);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Image upload failed');
    } finally {
      setUploading(false);
    }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      await api.put('/entrepreneur/profile', {
        businessName: profileForm.businessName,
        categorySlug: profileForm.categorySlug,
        skills: profileForm.skillsText.split(',').map((s) => s.trim()).filter(Boolean),
        experienceYears: Number(profileForm.experienceYears),
        city: profileForm.city,
        state: profileForm.state,
        location: profileForm.location,
        bio: profileForm.bio,
        photoUrl: profileForm.photoUrl,
      });
      notifyOk('Workshop profile updated successfully!');
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save profile');
    }
  };

  const saveService = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        title: svcForm.title,
        description: svcForm.description,
        price: Number(svcForm.price),
        estimatedDuration: svcForm.estimatedDuration,
      };
      if (svcForm.id) await api.put(`/entrepreneur/services/${svcForm.id}`, payload);
      else await api.post('/entrepreneur/services', payload);
      setSvcForm({ id: '', title: '', description: '', price: '', estimatedDuration: '1-2 hours' });
      notifyOk(svcForm.id ? 'Service updated!' : 'Service added!');
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save service');
    }
  };

  const removeService = async (id) => {
    await api.delete(`/entrepreneur/services/${id}`);
    notifyOk('Service removed.');
    loadAll();
  };

  const saveProduct = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: prodForm.name,
        description: prodForm.description,
        price: Number(prodForm.price),
        stock: Number(prodForm.stock),
        images: prodForm.imageUrl ? [prodForm.imageUrl] : [],
      };
      if (prodForm.id) await api.put(`/entrepreneur/products/${prodForm.id}`, payload);
      else await api.post('/entrepreneur/products', payload);
      setProdForm({ id: '', name: '', description: '', price: '', stock: 1, imageUrl: '' });
      notifyOk(prodForm.id ? 'Product updated!' : 'Product listed!');
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save product');
    }
  };

  const removeProduct = async (id) => {
    await api.delete(`/entrepreneur/products/${id}`);
    notifyOk('Product deleted.');
    loadAll();
  };

  const updateRequest = async (id, status) => {
    try {
      await api.patch(`/requests/${id}/status`, { status });
      notifyOk(`Service request updated to ${status.replace('_', ' ')}`);
      fetchNotifications();
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update request');
    }
  };

  const updateOrder = async (id, status) => {
    try {
      await api.patch(`/orders/${id}/status`, { status });
      notifyOk(`Order status updated to ${status}`);
      fetchNotifications();
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update order');
    }
  };

  const saveAvailability = async (e) => {
    e.preventDefault();
    try {
      await api.put('/entrepreneur/availability', availForm);
      notifyOk('Availability schedule saved!');
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save availability');
    }
  };

  if (loading) return <LoadingSpinner label="Loading workshop dashboard..." />;

  const ent = dash?.entrepreneur;
  const stats = dash?.stats || {};

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-stone-900">
            {ent?.businessName || 'Micro-Entrepreneur Dashboard'}
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Manage services, handmade products, customer bookings, and earnings
          </p>
        </div>

        {ent && (
          <div
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border ${
              ent.verificationStatus === 'approved'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : ent.verificationStatus === 'pending'
                  ? 'bg-amber-50 border-amber-200 text-amber-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {ent.verificationStatus === 'approved' ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : ent.verificationStatus === 'pending' ? (
              <Clock3 className="w-4 h-4" />
            ) : (
              <AlertCircle className="w-4 h-4" />
            )}
            Verification: {ent.verificationStatus.toUpperCase()}
          </div>
        )}
      </div>

      {ent?.verificationStatus === 'pending' && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-sm">
          <strong>Awaiting Admin Approval:</strong> You can set up your services, products, and availability now. Once approved by an administrator, your workshop becomes publicly visible to customers.
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 pb-2 border-b border-stone-200">
        {TABS.map((tb) => {
          const Icon = tb.icon;
          const isAct = activeTab === tb.key;
          return (
            <button
              key={tb.key}
              type="button"
              onClick={() => navigate(tb.path)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                isAct
                  ? 'bg-[#C2410C] text-white shadow-sm'
                  : 'bg-white border border-stone-300 text-stone-700 hover:bg-amber-50'
              }`}
            >
              <Icon className="w-4 h-4" /> {tb.label}
            </button>
          );
        })}
      </div>

      <ErrorBanner message={error} onRetry={loadAll} />
      {msg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold">
          {msg}
        </div>
      )}

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Earnings', val: formatINR(stats.totalEarnings), sub: 'Services + Delivered Orders' },
              { label: 'Active Bookings', val: stats.requestCounts?.active || 0, sub: `${stats.requestCounts?.pending || 0} pending` },
              { label: 'Completed Jobs', val: stats.requestCounts?.completed || 0, sub: `${stats.servicesCount || 0} services listed` },
              { label: 'Product Orders', val: stats.ordersCount || 0, sub: `${stats.productsCount || 0} active items` },
            ].map((k) => (
              <div key={k.label} className="card-craft p-5">
                <div className="text-xs font-bold text-stone-500 uppercase">{k.label}</div>
                <div className="text-2xl sm:text-3xl font-extrabold text-[#14532D] mt-1">{k.val}</div>
                <div className="text-xs text-stone-500 mt-1">{k.sub}</div>
              </div>
            ))}
          </div>

          <div className="card-craft p-6">
            <h2 className="font-display text-xl font-bold mb-4">Monthly Revenue Overview (INR)</h2>
            <div className="h-72 w-full">
              {dash?.earningsTrend?.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dash.earningsTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip formatter={(v) => formatINR(v)} />
                    <Legend />
                    <Bar dataKey="services" name="Service Earnings" fill="#C2410C" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="products" name="Product Orders" fill="#14532D" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-sm text-stone-500">
                  Complete service requests or product orders to see monthly revenue trends.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PROFILE */}
      {activeTab === 'profile' && (
        <form onSubmit={saveProfile} className="card-craft p-6 max-w-3xl space-y-4">
          <h2 className="font-display text-xl font-bold">Workshop &amp; Profile Details</h2>
          <div className="flex flex-wrap items-center gap-4">
            {profileForm.photoUrl && (
              <img
                src={resolveImageUrl(profileForm.photoUrl)}
                alt="Workshop"
                className="w-20 h-20 rounded-2xl object-cover border border-stone-200"
              />
            )}
            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-stone-300 bg-amber-50 text-xs font-bold text-[#9A3412] cursor-pointer">
              <Upload className="w-4 h-4" />
              {uploading ? 'Compressing & Uploading...' : 'Upload Profile Photo (<= 500 KB)'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleUploadImage(e.target.files?.[0], (url) => setProfileForm((p) => ({ ...p, photoUrl: url })))}
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1">Business / Workshop Name</label>
              <input
                type="text"
                required
                value={profileForm.businessName}
                onChange={(e) => setProfileForm((p) => ({ ...p, businessName: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Category</label>
              <select
                value={profileForm.categorySlug}
                onChange={(e) => setProfileForm((p) => ({ ...p, categorySlug: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-sm"
              >
                {categories.map((c) => (
                  <option key={c._id} value={c.slug}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Skills (comma separated)</label>
              <input
                type="text"
                required
                value={profileForm.skillsText}
                onChange={(e) => setProfileForm((p) => ({ ...p, skillsText: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Years of Experience</label>
              <input
                type="number"
                min="0"
                max="70"
                value={profileForm.experienceYears}
                onChange={(e) => setProfileForm((p) => ({ ...p, experienceYears: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">City</label>
              <input
                type="text"
                required
                value={profileForm.city}
                onChange={(e) => setProfileForm((p) => ({ ...p, city: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Area / Market Location</label>
              <input
                type="text"
                required
                value={profileForm.location}
                onChange={(e) => setProfileForm((p) => ({ ...p, location: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Craft Bio</label>
            <textarea
              rows={3}
              value={profileForm.bio}
              onChange={(e) => setProfileForm((p) => ({ ...p, bio: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>

          <button type="submit" className="px-6 py-2.5 rounded-xl bg-[#14532D] text-white font-bold text-sm cursor-pointer">
            Save Profile
          </button>
        </form>
      )}

      {/* TAB 3: SERVICES */}
      {activeTab === 'services' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={saveService} className="lg:col-span-5 card-craft p-5 space-y-3">
            <h2 className="font-display text-xl font-bold">
              {svcForm.id ? 'Edit Service' : 'Add New Service'}
            </h2>
            <input
              type="text"
              required
              placeholder="Service Title (e.g. Shoe Sole Repair)"
              value={svcForm.title}
              onChange={(e) => setSvcForm((s) => ({ ...s, title: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
            <textarea
              rows={2}
              placeholder="What is included in this service?"
              value={svcForm.description}
              onChange={(e) => setSvcForm((s) => ({ ...s, description: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                required
                min="10"
                placeholder="Price (INR)"
                value={svcForm.price}
                onChange={(e) => setSvcForm((s) => ({ ...s, price: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
              <input
                type="text"
                placeholder="Duration (e.g. 2 hours)"
                value={svcForm.estimatedDuration}
                onChange={(e) => setSvcForm((s) => ({ ...s, estimatedDuration: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div className="flex gap-2">
              <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#C2410C] text-white font-bold text-sm cursor-pointer">
                {svcForm.id ? 'Update Service' : 'Add Service'}
              </button>
              {svcForm.id && (
                <button
                  type="button"
                  onClick={() => setSvcForm({ id: '', title: '', description: '', price: '', estimatedDuration: '1-2 hours' })}
                  className="px-4 py-2.5 rounded-xl border border-stone-300 text-sm"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {services.map((s) => (
              <div key={s._id} className="card-craft p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="font-bold text-stone-900">{s.title}</div>
                  <div className="text-xs text-stone-600">{s.description}</div>
                  <div className="text-xs font-bold text-[#14532D] mt-1">
                    {formatINR(s.price)} · {s.estimatedDuration}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setSvcForm({
                        id: s._id,
                        title: s.title,
                        description: s.description,
                        price: s.price,
                        estimatedDuration: s.estimatedDuration,
                      })
                    }
                    className="p-2 rounded-lg border border-stone-300 hover:bg-amber-50 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeService(s._id)}
                    className="p-2 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: PRODUCTS */}
      {activeTab === 'products' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={saveProduct} className="lg:col-span-5 card-craft p-5 space-y-3">
            <h2 className="font-display text-xl font-bold">
              {prodForm.id ? 'Edit Product' : 'Add Handmade Product'}
            </h2>
            <input
              type="text"
              required
              placeholder="Product Name (e.g. Terracotta Matka 5L)"
              value={prodForm.name}
              onChange={(e) => setProdForm((p) => ({ ...p, name: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
            <textarea
              rows={2}
              placeholder="Materials, dimensions & care details"
              value={prodForm.description}
              onChange={(e) => setProdForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                required
                min="10"
                placeholder="Price (INR)"
                value={prodForm.price}
                onChange={(e) => setProdForm((p) => ({ ...p, price: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
              <input
                type="number"
                required
                min="0"
                placeholder="Stock Qty"
                value={prodForm.stock}
                onChange={(e) => setProdForm((p) => ({ ...p, stock: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>

            <div className="flex items-center gap-3">
              {prodForm.imageUrl && (
                <img src={resolveImageUrl(prodForm.imageUrl)} alt="Preview" className="w-14 h-14 rounded-lg object-contain border" />
              )}
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-stone-300 bg-amber-50 text-xs font-bold text-[#9A3412] cursor-pointer">
                <Upload className="w-4 h-4" />
                {uploading ? 'Uploading...' : 'Upload Photo (<= 500 KB)'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    handleUploadImage(e.target.files?.[0], (url) => setProdForm((p) => ({ ...p, imageUrl: url })))
                  }
                />
              </label>
            </div>

            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#14532D] text-white font-bold text-sm cursor-pointer">
              {prodForm.id ? 'Update Product' : 'Publish Product'}
            </button>
          </form>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {products.map((p) => (
              <div key={p._id} className="card-craft p-4 flex gap-3 items-center">
                <img
                  src={resolveImageUrl(p.images?.[0])}
                  alt={p.name}
                  className="w-16 h-16 rounded-xl object-contain bg-amber-50 p-1 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-sm text-stone-900 truncate">{p.name}</div>
                  <div className="text-xs font-bold text-[#14532D]">
                    {formatINR(p.price)} · Stock: {p.stock}
                  </div>
                  <div className="flex gap-2 mt-2">
                    <button
                      type="button"
                      onClick={() =>
                        setProdForm({
                          id: p._id,
                          name: p.name,
                          description: p.description,
                          price: p.price,
                          stock: p.stock,
                          imageUrl: p.images?.[0] || '',
                        })
                      }
                      className="px-2.5 py-1 rounded-lg border border-stone-300 text-xs font-bold"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => removeProduct(p._id)}
                      className="px-2.5 py-1 rounded-lg border border-rose-200 text-rose-600 text-xs font-bold"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: REQUESTS & ORDERS */}
      {activeTab === 'requests' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h2 className="font-display text-xl font-bold">Incoming Service Requests ({requests.length})</h2>
            {requests.map((r) => (
              <div key={r._id} className="card-craft p-4 space-y-2">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <div className="font-bold text-stone-900">{r.serviceTitle}</div>
                    <div className="text-xs text-stone-600">
                      {r.customer?.name} ({r.customer?.phone}) · {r.scheduledDate} {r.timeSlot}
                    </div>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold uppercase ${STATUS_COLORS[r.status] || ''}`}>
                    {r.status.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-xs text-stone-600">{r.description} — <em>{r.address}</em></p>
                <div className="flex flex-wrap gap-2 pt-2 border-t border-stone-100">
                  {r.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        onClick={() => updateRequest(r._id, 'accepted')}
                        className="px-3 py-1.5 rounded-lg bg-[#14532D] text-white text-xs font-bold cursor-pointer"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => updateRequest(r._id, 'rejected')}
                        className="px-3 py-1.5 rounded-lg border border-rose-300 text-rose-700 text-xs font-bold cursor-pointer"
                      >
                        Reject
                      </button>
                    </>
                  )}
                  {r.status === 'accepted' && (
                    <button
                      type="button"
                      onClick={() => updateRequest(r._id, 'in_progress')}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                    >
                      Mark In Progress
                    </button>
                  )}
                  {['accepted', 'in_progress'].includes(r.status) && (
                    <button
                      type="button"
                      onClick={() => updateRequest(r._id, 'completed')}
                      className="px-3 py-1.5 rounded-lg bg-[#C2410C] text-white text-xs font-bold cursor-pointer"
                    >
                      Mark Completed
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-3">
            <h2 className="font-display text-xl font-bold">Product Orders ({orders.length})</h2>
            {orders.map((o) => (
              <div key={o._id} className="card-craft p-4 space-y-2">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="font-bold text-stone-900">{o.orderNumber}</div>
                    <div className="text-xs text-stone-600">
                      {o.customer?.name} · {o.city} · {formatDate(o.createdAt)}
                    </div>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold uppercase ${STATUS_COLORS[o.status] || ''}`}>
                    {o.status}
                  </span>
                </div>
                <div className="text-xs text-stone-700">
                  {o.items.map((it) => `${it.name} ×${it.quantity}`).join(', ')} — <strong>{formatINR(o.totalAmount)}</strong>
                </div>
                {o.status !== 'cancelled' && o.status !== 'delivered' && (
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-stone-100">
                    {o.status === 'placed' && (
                      <button
                        type="button"
                        onClick={() => updateOrder(o._id, 'confirmed')}
                        className="px-3 py-1.5 rounded-lg bg-sky-700 text-white text-xs font-bold cursor-pointer"
                      >
                        Confirm Order
                      </button>
                    )}
                    {['placed', 'confirmed'].includes(o.status) && (
                      <button
                        type="button"
                        onClick={() => updateOrder(o._id, 'shipped')}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                      >
                        Mark Shipped
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => updateOrder(o._id, 'delivered')}
                      className="px-3 py-1.5 rounded-lg bg-[#14532D] text-white text-xs font-bold cursor-pointer"
                    >
                      Mark Delivered
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: AVAILABILITY */}
      {activeTab === 'availability' && (
        <form onSubmit={saveAvailability} className="card-craft p-6 max-w-2xl space-y-5">
          <h2 className="font-display text-xl font-bold">Working Days &amp; Service Slots</h2>

          <label className="flex items-center gap-3 p-3 rounded-xl bg-amber-50 border border-amber-200 cursor-pointer">
            <input
              type="checkbox"
              checked={availForm.isAvailable}
              onChange={(e) => setAvailForm((a) => ({ ...a, isAvailable: e.target.checked }))}
              className="accent-[#14532D] w-4 h-4"
            />
            <span className="text-sm font-bold text-stone-900">Currently accepting new customer bookings</span>
          </label>

          <div>
            <div className="text-xs font-bold text-stone-700 mb-2">Available Days</div>
            <div className="flex flex-wrap gap-2">
              {ALL_DAYS.map((d) => {
                const active = availForm.days.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() =>
                      setAvailForm((a) => ({
                        ...a,
                        days: active ? a.days.filter((x) => x !== d) : [...a.days, d],
                      }))
                    }
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                      active ? 'bg-[#14532D] text-white border-[#14532D]' : 'bg-white border-stone-300'
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="text-xs font-bold text-stone-700 mb-2">Preferred Time Slots</div>
            <div className="flex flex-wrap gap-2">
              {ALL_SLOTS.map((s) => {
                const active = availForm.slots.includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() =>
                      setAvailForm((a) => ({
                        ...a,
                        slots: active ? a.slots.filter((x) => x !== s) : [...a.slots, s],
                      }))
                    }
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                      active ? 'bg-[#C2410C] text-white border-[#C2410C]' : 'bg-white border-stone-300'
                    }`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>

          <button type="submit" className="px-6 py-2.5 rounded-xl bg-[#14532D] text-white font-bold text-sm cursor-pointer">
            Save Schedule
          </button>
        </form>
      )}
    </div>
  );
}
