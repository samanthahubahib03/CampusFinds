import { useState } from 'react';
import { AuthContext } from './AuthContext.jsx';
import { API_BASE } from '../config.js';

const KEY = 'campusfinds_session';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; }
  });

  const login = async (idNumber, password) => {
    const res = await fetch(`${API_BASE}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id_num: idNumber, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || 'Invalid ID Number or password.');
    setUser(data);
    localStorage.setItem(KEY, JSON.stringify(data));
    return data;
  };

  const updateProfile = async (data) => {
    const res = await fetch(`${API_BASE}/api/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${user?.token || ''}`,
      },
      body: JSON.stringify(data),
    });
    const updated = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(updated.message || 'Could not update your profile.');
    const next = { ...updated, token: user?.token };
    setUser(next);
    localStorage.setItem(KEY, JSON.stringify(next));
    return next;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem(KEY);
  };

  return <AuthContext.Provider value={{ user, login, updateProfile, logout }}>{children}</AuthContext.Provider>;
}
