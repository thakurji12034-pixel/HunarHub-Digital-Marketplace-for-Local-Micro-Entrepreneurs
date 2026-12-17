import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ErrorBanner } from '../components/StateViews';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await login(email.trim(), password);
      if (res.user.role === 'admin') navigate('/admin');
      else if (res.user.role === 'entrepreneur') navigate('/entrepreneur');
      else navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Check credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail, demoPass) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError('');
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="card-craft p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-1">
          <h1 className="font-display text-3xl font-bold text-stone-900">Welcome Back</h1>
          <p className="text-sm text-stone-600">Sign in to HunarHub as Customer, Artisan, or Admin</p>
        </div>

        <ErrorBanner message={error} />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-[#C2410C]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-[#C2410C]"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-[#C2410C] text-white font-bold text-sm hover:bg-[#9A3412] inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        {/* Demo Quick Fill */}
        <div className="pt-4 border-t border-stone-200 space-y-2">
          <div className="text-xs font-bold text-stone-500 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-[#D97706]" /> Quick Demo Login Shortcuts
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('ananya@hunarhub.in', 'Hunar@123')}
              className="px-2 py-2 rounded-xl border border-stone-300 text-xs font-bold hover:bg-amber-50 cursor-pointer"
            >
              Customer
            </button>
            <button
              type="button"
              onClick={() => fillDemo('ramesh.kumhar@hunarhub.in', 'Hunar@123')}
              className="px-2 py-2 rounded-xl border border-stone-300 text-xs font-bold hover:bg-amber-50 cursor-pointer"
            >
              Artisan
            </button>
            <button
              type="button"
              onClick={() => fillDemo('admin@hunarhub.in', 'Admin@HunarHub2026')}
              className="px-2 py-2 rounded-xl border border-stone-300 text-xs font-bold hover:bg-emerald-50 cursor-pointer"
            >
              Admin
            </button>
          </div>
        </div>

        <p className="text-center text-sm text-stone-600">
          New to HunarHub?{' '}
          <Link to="/register" className="font-bold text-[#C2410C] hover:underline">
            Create an Account
          </Link>
        </p>
      </div>
    </div>
  );
}
