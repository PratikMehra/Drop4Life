import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('d4l_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(true);

  const saveSession = (token, userData) => {
    if (token) localStorage.setItem('d4l_token', token);
    if (userData) {
      localStorage.setItem('d4l_user', JSON.stringify(userData));
      setUser(userData);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('d4l_token');
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get('/api/auth/me')
      .then((res) => {
        if (res.data?.user) saveSession(token, res.data.user);
      })
      .catch(() => {
        localStorage.removeItem('d4l_token');
        localStorage.removeItem('d4l_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/api/auth/login', { email, password });
    saveSession(res.data.access_token, res.data.user);
    return res.data;
  };

  const signup = async (payload) => {
    const res = await api.post('/api/auth/signup', payload);
    saveSession(res.data.access_token, res.data.user);
    return res.data;
  };

  const phoneLogin = async (phone, password) => {
    const res = await api.post('/api/auth/phone-login', { phone, password });
    saveSession(res.data.access_token, res.data.user);
    return res.data;
  };

  const phoneSignup = async (payload) => {
    const res = await api.post('/api/auth/phone-signup', payload);
    saveSession(res.data.access_token, res.data.user);
    return res.data;
  };

  const googleLogin = async (credential) => {
    const res = await api.post('/api/auth/google', { credential });
    saveSession(res.data.access_token, res.data.user);
    return res.data; // includes needs_onboarding
  };

  const updateProfile = async (payload) => {
    const res = await api.patch('/api/auth/profile', payload);
    saveSession(localStorage.getItem('d4l_token'), res.data.user);
    return res.data.user;
  };

  const logout = () => {
    localStorage.removeItem('d4l_token');
    localStorage.removeItem('d4l_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        login,
        signup,
        phoneLogin,
        phoneSignup,
        googleLogin,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);