import React, { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('ps_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('ps_token');
    if (!token) {
      setLoading(false);
      return;
    }

    api
      .get('/auth/me')
      .then((res) => {
        setUser(res.data.user);
        localStorage.setItem('ps_user', JSON.stringify(res.data.user));
      })
      .catch(() => {
        localStorage.removeItem('ps_token');
        localStorage.removeItem('ps_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const persistAuth = (token, userData) => {
    localStorage.setItem('ps_token', token);
    localStorage.setItem('ps_user', JSON.stringify(userData));
    setUser(userData);
  };

  const login = async (identifier, password, expectedRole) => {
    const res = await api.post('/auth/login', {
      username: identifier,
      email: identifier,
      password,
      ...(expectedRole ? { expected_role: expectedRole } : {}),
    });
    persistAuth(res.data.token, res.data.user);
    return res.data.user;
  };

  const adminLogin = async (identifier, password) => {
    const res = await api.post('/auth/admin-login', {
      username: identifier,
      email: identifier,
      password,
    });
    persistAuth(res.data.token, res.data.user);
    return res.data.user;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload);
    persistAuth(res.data.token, res.data.user);
    return res.data.user;
  };

  const refreshProfile = async () => {
    const res = await api.get('/auth/me');
    setUser(res.data.user);
    localStorage.setItem('ps_user', JSON.stringify(res.data.user));
    return res.data.user;
  };

  const logout = () => {
    localStorage.removeItem('ps_token');
    localStorage.removeItem('ps_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        adminLogin,
        register,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

export function getDashboardHome(role) {
  switch (role) {
    case 'government':
      return '/government/dashboard';
    case 'startup':
      return '/startup/dashboard';
    case 'expert':
      return '/expert/dashboard';
    case 'admin':
      return '/admin/dashboard';
    default:
      return '/';
  }
}
