import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Hammer,
  Menu,
  X,
  ShoppingBag,
  Bell,
  Globe,
  UserCircle,
  LogOut,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const { user, lang, toggleLang, t, logout, notifications, unreadCount, markNotificationsRead } =
    useAuth();
  const { totalItems } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  const navClass = ({ isActive }) =>
    `px-3 py-2 rounded-xl text-sm font-semibold transition ${
      isActive
        ? 'bg-[#C2410C] text-white shadow-sm'
        : 'text-stone-700 hover:bg-amber-100/70 hover:text-[#9A3412]'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[#FAF7F2]/95 backdrop-blur border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#C2410C] to-[#D97706] text-white flex items-center justify-center shadow-sm">
            <Hammer className="w-5 h-5" />
          </div>
          <div>
            <div className="font-display font-bold text-lg leading-none text-[#7C2D12]">
              HunarHub
            </div>
            <div className="text-[11px] text-stone-500 font-medium">{t.brandTag}</div>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1">
          <NavLink to="/" end className={navClass}>
            {t.home}
          </NavLink>
          <NavLink to="/browse" className={navClass}>
            {t.browseArtisans}
          </NavLink>
          <NavLink to="/products" className={navClass}>
            {t.products}
          </NavLink>
          {user?.role === 'customer' && (
            <>
              <NavLink to="/my-orders" className={navClass}>
                {t.myOrders}
              </NavLink>
              <NavLink to="/my-requests" className={navClass}>
                {t.myRequests}
              </NavLink>
              <NavLink to="/complaints" className={navClass}>
                {t.support}
              </NavLink>
            </>
          )}
          {user?.role === 'entrepreneur' && (
            <NavLink to="/entrepreneur" className={navClass}>
              <span className="inline-flex items-center gap-1.5">
                <Store className="w-4 h-4" /> {t.dashboard}
              </span>
            </NavLink>
          )}
          {user?.role === 'admin' && (
            <NavLink to="/admin" className={navClass}>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" /> {t.adminPanel}
              </span>
            </NavLink>
          )}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleLang}
            title="Switch English / Hindi"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-stone-300 bg-white text-xs font-bold text-stone-700 hover:bg-amber-50 cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-[#C2410C]" />
            {lang === 'en' ? 'EN / हिं' : 'हिं / EN'}
          </button>

          {(!user || user.role === 'customer') && (
            <Link
              to="/cart"
              aria-label="Shopping Cart"
              className="relative p-2 rounded-xl border border-stone-300 bg-white hover:bg-amber-50 text-stone-700"
            >
              <ShoppingBag className="w-5 h-5" />
              {totalItems > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-[#C2410C] text-white text-[11px] font-bold w-5 h-5 rounded-full flex items-center justify-center">
                  {totalItems}
                </span>
              )}
            </Link>
          )}

          {user && (
            <div className="relative">
              <button
                type="button"
                aria-label="Notifications"
                onClick={() => {
                  setBellOpen((o) => !o);
                  if (!bellOpen && unreadCount > 0) markNotificationsRead();
                }}
                className="relative p-2 rounded-xl border border-stone-300 bg-white hover:bg-amber-50 text-stone-700 cursor-pointer"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-[#14532D] text-white text-[11px] font-bold w-5 h-5 rounded-full flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
              {bellOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-white border border-stone-200 rounded-2xl shadow-xl p-3 z-50">
                  <div className="flex items-center justify-between pb-2 border-b border-stone-100">
                    <span className="font-bold text-sm text-stone-800">Notifications</span>
                    <button
                      type="button"
                      onClick={() => setBellOpen(false)}
                      className="text-xs text-stone-500 hover:text-stone-800"
                    >
                      Close
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-stone-100">
                    {notifications.length === 0 ? (
                      <p className="py-6 text-center text-xs text-stone-500">No notifications yet.</p>
                    ) : (
                      notifications.slice(0, 8).map((n) => (
                        <Link
                          key={n._id}
                          to={n.link || '/'}
                          onClick={() => setBellOpen(false)}
                          className="block py-2.5 px-1 hover:bg-amber-50/60 rounded-lg"
                        >
                          <div className="text-xs font-bold text-stone-800">{n.title}</div>
                          <div className="text-xs text-stone-600 mt-0.5">{n.message}</div>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {user ? (
            <div className="hidden sm:flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-100/80 text-[#7C2D12] text-xs font-bold">
                <UserCircle className="w-4 h-4" />
                {user.name.split(' ')[0]} ({user.role})
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-stone-300 bg-white text-xs font-bold text-stone-700 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
              >
                <LogOut className="w-4 h-4" /> {t.logout}
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/login"
                className="px-3.5 py-2 rounded-xl border border-stone-300 bg-white text-sm font-semibold text-stone-800 hover:bg-stone-100"
              >
                {t.login}
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-xl bg-[#14532D] text-white text-sm font-semibold hover:bg-[#166534]"
              >
                {t.register}
              </Link>
            </div>
          )}

          <button
            type="button"
            aria-label="Toggle Menu"
            onClick={() => setMenuOpen((o) => !o)}
            className="lg:hidden p-2 rounded-xl border border-stone-300 bg-white text-stone-700"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {menuOpen && (
        <div className="lg:hidden border-t border-stone-200 bg-white px-4 py-4 space-y-2">
          <NavLink to="/" end onClick={() => setMenuOpen(false)} className="block px-3 py-2.5 rounded-xl font-semibold text-stone-800 hover:bg-amber-50">
            {t.home}
          </NavLink>
          <NavLink to="/browse" onClick={() => setMenuOpen(false)} className="block px-3 py-2.5 rounded-xl font-semibold text-stone-800 hover:bg-amber-50">
            {t.browseArtisans}
          </NavLink>
          <NavLink to="/products" onClick={() => setMenuOpen(false)} className="block px-3 py-2.5 rounded-xl font-semibold text-stone-800 hover:bg-amber-50">
            {t.products}
          </NavLink>
          {user?.role === 'customer' && (
            <>
              <NavLink to="/my-orders" onClick={() => setMenuOpen(false)} className="block px-3 py-2.5 rounded-xl font-semibold text-stone-800 hover:bg-amber-50">
                {t.myOrders}
              </NavLink>
              <NavLink to="/my-requests" onClick={() => setMenuOpen(false)} className="block px-3 py-2.5 rounded-xl font-semibold text-stone-800 hover:bg-amber-50">
                {t.myRequests}
              </NavLink>
              <NavLink to="/complaints" onClick={() => setMenuOpen(false)} className="block px-3 py-2.5 rounded-xl font-semibold text-stone-800 hover:bg-amber-50">
                {t.support}
              </NavLink>
            </>
          )}
          {user?.role === 'entrepreneur' && (
            <NavLink to="/entrepreneur" onClick={() => setMenuOpen(false)} className="block px-3 py-2.5 rounded-xl font-semibold text-[#C2410C] bg-amber-50">
              {t.dashboard}
            </NavLink>
          )}
          {user?.role === 'admin' && (
            <NavLink to="/admin" onClick={() => setMenuOpen(false)} className="block px-3 py-2.5 rounded-xl font-semibold text-[#14532D] bg-emerald-50">
              {t.adminPanel}
            </NavLink>
          )}
          <div className="pt-2 border-t border-stone-200 flex gap-2">
            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-2.5 rounded-xl bg-rose-600 text-white font-semibold"
              >
                {t.logout} ({user.name.split(' ')[0]})
              </button>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="flex-1 text-center py-2.5 rounded-xl border border-stone-300 font-semibold"
                >
                  {t.login}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMenuOpen(false)}
                  className="flex-1 text-center py-2.5 rounded-xl bg-[#14532D] text-white font-semibold"
                >
                  {t.register}
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
