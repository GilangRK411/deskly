import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { authApi } from '../api/index.js';

/**
 * AuthContext - state user global + aksi login/logout.
 * Token & data user disimpan di localStorage agar bertahan saat refresh.
 */
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('absensi_user')) || null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(() => !!localStorage.getItem('absensi_token'));

  // Saat aplikasi dibuka: validasi token ke server & ambil data user terbaru
  useEffect(() => {
    const token = localStorage.getItem('absensi_token');
    if (!token) return;
    authApi
      .me()
      .then((res) => {
        if (res.data) {
          setUser(res.data);
          localStorage.setItem('absensi_user', JSON.stringify(res.data));
        }
      })
      .catch(() => {
        // 401 sudah ditangani interceptor
      })
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await authApi.login(email, password);
    const { accessToken, user: userData } = res.data;
    localStorage.setItem('absensi_token', accessToken);
    localStorage.setItem('absensi_user', JSON.stringify(userData));
    setUser(userData);
    return userData;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('absensi_token');
    localStorage.removeItem('absensi_user');
    setUser(null);
  }, []);

  /** Perbarui data user di context + localStorage (mis. setelah edit profil) */
  const updateUser = useCallback((userData) => {
    setUser(userData);
    localStorage.setItem('absensi_user', JSON.stringify(userData));
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus dipakai di dalam <AuthProvider>');
  return ctx;
}
