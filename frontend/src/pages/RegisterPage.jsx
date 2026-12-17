import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { ErrorBanner } from '../components/StateViews';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [role, setRole] = useState('customer');
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    city: '',
    address: '',
    businessName: '',
    categorySlug: 'potter-kumhar',
    skillsText: '',
    experienceYears: 2,
    location: '',
    bio: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.get('/marketplace/categories').then((r) => setCategories(r.data.categories || [])).catch(() => {});
  }, []);

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim(),
        role,
        city: form.city.trim(),
        address: form.address.trim(),
      };
      if (role === 'entrepreneur') {
        payload.businessName = form.businessName.trim() || `${form.name.trim()}'s Workshop`;
        payload.categorySlug = form.categorySlug;
        payload.skills = form.skillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        payload.experienceYears = Number(form.experienceYears) || 1;
        payload.location = form.location.trim() || form.city.trim();
        payload.bio = form.bio.trim();
      }

      await register(payload);
      navigate(role === 'entrepreneur' ? '/entrepreneur' : '/');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-10">
      <div className="card-craft p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-1">
          <h1 className="font-display text-3xl font-bold text-stone-900">Join HunarHub</h1>
          <p className="text-sm text-stone-600">Select how you want to use the marketplace</p>
        </div>

        {/* Role Selector */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setRole('customer')}
            className={`p-3.5 rounded-xl border-2 text-left transition cursor-pointer ${
              role === 'customer'
                ? 'border-[#C2410C] bg-amber-50'
                : 'border-stone-200 bg-white'
            }`}
          >
            <div className="font-bold text-sm text-stone-900">Customer</div>
            <div className="text-xs text-stone-600">Book local services &amp; buy crafts</div>
          </button>
          <button
            type="button"
            onClick={() => setRole('entrepreneur')}
            className={`p-3.5 rounded-xl border-2 text-left transition cursor-pointer ${
              role === 'entrepreneur'
                ? 'border-[#14532D] bg-emerald-50'
                : 'border-stone-200 bg-white'
            }`}
          >
            <div className="font-bold text-sm text-stone-900">Micro-Entrepreneur</div>
            <div className="text-xs text-stone-600">List skills, services &amp; products</div>
          </button>
        </div>

        <ErrorBanner message={error} />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => update('name', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Phone Number</label>
              <input
                type="text"
                required
                value={form.phone}
                onChange={(e) => update('phone', e.target.value)}
                placeholder="98XXXXXXXX"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Password (min 6 chars)</label>
              <input
                type="password"
                required
                value={form.password}
                onChange={(e) => update('password', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">City</label>
              <input
                type="text"
                required
                value={form.city}
                onChange={(e) => update('city', e.target.value)}
                placeholder="e.g. Jaipur, Agra, Pune"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Street / Area Address</label>
              <input
                type="text"
                required
                value={form.address}
                onChange={(e) => update('address', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>

          {role === 'entrepreneur' && (
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-3">
              <div className="text-xs font-bold text-[#14532D] uppercase">
                Artisan Workshop Details (Admin approval required before public listing)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">Shop / Workshop Name</label>
                  <input
                    type="text"
                    required
                    value={form.businessName}
                    onChange={(e) => update('businessName', e.target.value)}
                    placeholder="e.g. Ramesh Clay Studio"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">Category</label>
                  <select
                    value={form.categorySlug}
                    onChange={(e) => update('categorySlug', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-sm"
                  >
                    {categories.map((c) => (
                      <option key={c._id} value={c.slug}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">Skills (comma separated)</label>
                  <input
                    type="text"
                    required
                    value={form.skillsText}
                    onChange={(e) => update('skillsText', e.target.value)}
                    placeholder="Wheel Throwing, Planters"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">Experience (Years)</label>
                  <input
                    type="number"
                    min="0"
                    max="70"
                    value={form.experienceYears}
                    onChange={(e) => update('experienceYears', e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">Short Bio</label>
                <textarea
                  rows={2}
                  value={form.bio}
                  onChange={(e) => update('bio', e.target.value)}
                  placeholder="Tell customers about your craft..."
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-sm"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-[#14532D] text-white font-bold text-sm hover:bg-[#166534] inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            {submitting ? 'Creating Account...' : `Register as ${role === 'entrepreneur' ? 'Micro-Entrepreneur' : 'Customer'}`}
          </button>
        </form>

        <p className="text-center text-sm text-stone-600">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-[#C2410C] hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
