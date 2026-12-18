import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('foodsphere_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('foodsphere_token'));
  const [publicSettings, setPublicSettings] = useState({
    restaurant_name: 'FoodSphere Kitchen & Bistro',
    restaurant_tagline: 'Smarter Dining. Better Management.',
    gst_rate: '5.00',
    currency_symbol: '₹',
  });
  const [loading, setLoading] = useState(true);

  const loadSettingsAndSession = async () => {
    try {
      const settingsRes = await api.get('/settings/public');
      if (settingsRes.data) {
        setPublicSettings((prev) => ({ ...prev, ...settingsRes.data }));
      }
    } catch {
      // Keep default public settings when backend is initializing or temporarily unreachable
    }

    const activeToken = localStorage.getItem('foodsphere_token');
    if (!activeToken) {
      setLoading(false);
      return;
    }

    try {
      const meRes = await api.get('/auth/me');
      setUser(meRes.data);
      localStorage.setItem('foodsphere_user', JSON.stringify(meRes.data));
    } catch (err) {
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        localStorage.removeItem('foodsphere_token');
        localStorage.removeItem('foodsphere_user');
        setToken(null);
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettingsAndSession();
  }, []);

  const login = async (username, password) => {
    const res = await api.post('/auth/login', { username, password });
    const { token: jwt, user: profile } = res.data;
    localStorage.setItem('foodsphere_token', jwt);
    localStorage.setItem('foodsphere_user', JSON.stringify(profile));
    setToken(jwt);
    setUser(profile);
    try {
      const sRes = await api.get('/settings/public');
      setPublicSettings((prev) => ({ ...prev, ...sRes.data }));
    } catch {
      // ignore optional settings refresh error
    }
    return profile;
  };

  const logout = () => {
    localStorage.removeItem('foodsphere_token');
    localStorage.removeItem('foodsphere_user');
    setToken(null);
    setUser(null);
  };

  const refreshProfile = async () => {
    const [meRes, settingsRes] = await Promise.all([
      api.get('/auth/me'),
      api.get('/settings/public'),
    ]);
    setUser(meRes.data);
    localStorage.setItem('foodsphere_user', JSON.stringify(meRes.data));
    setPublicSettings((prev) => ({ ...prev, ...settingsRes.data }));
  };

  const role = user?.role || '';
  const isAdmin = role === 'ROLE_ADMIN';
  const isManager = role === 'ROLE_MANAGER';
  const isManagerOrAdmin = isAdmin || isManager;

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        publicSettings,
        login,
        logout,
        refreshProfile,
        isAdmin,
        isManager,
        isManagerOrAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
