import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('studysync_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      localStorage.removeItem('studysync_user');
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  const fetchMe = useCallback(async () => {
    const token = localStorage.getItem('studysync_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const res = await api.get('/auth/me');
      setUser(res.data);
      localStorage.setItem('studysync_user', JSON.stringify(res.data));
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        localStorage.removeItem('studysync_token');
        localStorage.removeItem('studysync_user');
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
    };
    window.addEventListener('studysync:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('studysync:unauthorized', handleUnauthorized);
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('studysync_token', res.data.access_token);
    localStorage.setItem('studysync_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data.user;
  };

  const adminLogin = async (email, password) => {
    const res = await api.post('/auth/admin-login', { email, password });
    localStorage.setItem('studysync_token', res.data.access_token);
    localStorage.setItem('studysync_user', JSON.stringify(res.data.user));
    setUser(res.data.user);
    return res.data.user;
  };

  const register = async (formData) => {
    const res = await api.post('/auth/register', formData);
    // Do NOT auto-login after registration; require manual sign-in
    localStorage.removeItem('studysync_token');
    localStorage.removeItem('studysync_user');
    setUser(null);
    return res.data.user;
  };

  const logout = () => {
    localStorage.removeItem('studysync_token');
    localStorage.removeItem('studysync_user');
    setUser(null);
  };

  const updateUser = (updated) => {
    setUser(updated);
    localStorage.setItem('studysync_user', JSON.stringify(updated));
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, adminLogin, register, logout, updateUser, fetchMe }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}

