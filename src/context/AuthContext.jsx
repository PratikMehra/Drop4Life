import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('d4l_user');
    return saved ? JSON.parse(saved) : null;
  });

  useEffect(() => {
    const token = localStorage.getItem('d4l_token');
    if (token) {
      api.get('/api/auth/me')
        .then((res) => {
          setUser(res.data.user);
          localStorage.setItem('d4l_user', JSON.stringify(res.data.user));
        })
        .catch(() => {
          localStorage.removeItem('d4l_token');
          localStorage.removeItem('d4l_user');
          setUser(null);
        });
    }
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/api/auth/login', { email, password });
    localStorage.setItem('d4l_token', res.data.access_token);
    localStorage.setItem('d4l_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data;
  };

  const signup = async (formData) => {
    const res = await api.post('/api/auth/signup', formData);
    localStorage.setItem('d4l_token', res.data.access_token);
    localStorage.setItem('d4l_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem('d4l_token');
    localStorage.removeItem('d4l_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, setUser, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}