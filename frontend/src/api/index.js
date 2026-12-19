import client from './client.js';

/**
 * Kumpulan fungsi pemanggil API - dipakai halaman-halaman.
 * Semua request berupa URL relatif '/api/...' (same-origin).
 */

// ================= AUTH =================
export const authApi = {
  login: (email, password) => client.post('/auth/login', { email, password }),
  me: () => client.get('/auth/me'),
  updateProfile: (fullName, phone) => client.put('/auth/me', { fullName, phone }),
  changePassword: (oldPassword, newPassword) =>
    client.put('/auth/me/password', { oldPassword, newPassword }),
};

// ================= ABSENSI =================
export const attendanceApi = {
  today: () => client.get('/attendance/today'),
  history: (params = {}) =>
    client.get('/attendance/history', {
      params: { month: '', page: 1, limit: 10, ...params },
    }),
  summary: (month) => client.get('/attendance/summary', { params: { month } }),
  weekly: () => client.get('/attendance/weekly'),
  clockIn: (photoFile, note) => {
    const fd = new FormData();
    fd.append('photo', photoFile);
    if (note) fd.append('note', note);
    return client.post('/attendance/clock-in', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  clockOut: (photoFile, note) => {
    const fd = new FormData();
    fd.append('photo', photoFile);
    if (note) fd.append('note', note);
    return client.post('/attendance/clock-out', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

// ================= USERS (admin) =================
export const usersApi = {
  list: (params = {}) => client.get('/users', { params }),
  create: (data) => client.post('/users', data),
  update: (id, data) => client.put(`/users/${id}`, data),
  resetPassword: (id, newPassword) =>
    client.patch(`/users/${id}/password`, { newPassword }),
  remove: (id) => client.delete(`/users/${id}`),
};

// ================= ADMIN =================
export const adminApi = {
  overview: () => client.get('/admin/overview'),
  attendances: (params = {}) => client.get('/admin/attendances', { params }),
  /** Riwayat absensi lengkap satu karyawan (view only) */
  userAttendances: (userId, params = {}) =>
    client.get(`/admin/attendances/user/${userId}`, { params }),
};

/** URL foto absensi (disajikan gateway dari folder uploads) */
export const photoUrl = (filename) => `/uploads/${filename}`;
