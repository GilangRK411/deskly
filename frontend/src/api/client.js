import axios from 'axios';

/**
 * Instance axios tunggal untuk seluruh aplikasi.
 * - baseURL relatif '/api' (same-origin lewat API Gateway)
 * - otomatis menyisipkan Bearer token
 * - 401 -> auto logout & redirect ke halaman login
 */
const client = axios.create({
  baseURL: '/api',
  timeout: 30000,
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('absensi_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

client.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('absensi_token');
      localStorage.removeItem('absensi_user');
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  },
);

/** Ekstrak pesan error yang ramah user dari error axios */
export function getErrorMessage(err) {
  const msg = err?.response?.data?.message;
  if (typeof msg === 'string' && msg) return msg;
  if (Array.isArray(msg) && msg.length) return msg.join(', ');
  if (err?.code === 'ERR_NETWORK') return 'Tidak dapat terhubung ke server';
  return 'Terjadi kesalahan, silakan coba lagi';
}

export default client;
