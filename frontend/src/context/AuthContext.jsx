import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '../api/client';
import { DICT } from '../utils/i18n';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [entrepreneur, setEntrepreneur] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lang, setLang] = useState(() => localStorage.getItem('hunarhub_lang') || 'en');
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const toggleLang = () => {
    const next = lang === 'en' ? 'hi' : 'en';
    setLang(next);
    localStorage.setItem('hunarhub_lang', next);
  };

  const t = DICT[lang] || DICT.en;

  const fetchNotifications = useCallback(async () => {
    if (!localStorage.getItem('hunarhub_token')) return;
    try {
      const res = await api.get('/auth/notifications');
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch {
      // ignore passive notification polling errors
    }
  }, []);

  const refreshMe = useCallback(async () => {
    const token = localStorage.getItem('hunarhub_token');
    if (!token) {
      setUser(null);
      setEntrepreneur(null);
      setLoading(false);
      return;
    }
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.user);
      setEntrepreneur(res.data.entrepreneur || null);
      fetchNotifications();
    } catch {
      localStorage.removeItem('hunarhub_token');
      setUser(null);
      setEntrepreneur(null);
    } finally {
      setLoading(false);
    }
  }, [fetchNotifications]);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('hunarhub_token', res.data.token);
    setUser(res.data.user);
    setEntrepreneur(res.data.entrepreneur || null);
    fetchNotifications();
    return res.data;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload);
    localStorage.setItem('hunarhub_token', res.data.token);
    setUser(res.data.user);
    setEntrepreneur(res.data.entrepreneur || null);
    fetchNotifications();
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem('hunarhub_token');
    setUser(null);
    setEntrepreneur(null);
    setNotifications([]);
    setUnreadCount(0);
  };

  const markNotificationsRead = async () => {
    try {
      await api.patch('/auth/notifications/read');
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // ignore
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        entrepreneur,
        setEntrepreneur,
        loading,
        lang,
        toggleLang,
        t,
        login,
        register,
        logout,
        refreshMe,
        notifications,
        unreadCount,
        fetchNotifications,
        markNotificationsRead,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
