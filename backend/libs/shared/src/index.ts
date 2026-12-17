/**
 * Shared library (monorepo) - kontrak tipe yang dipakai lintas microservice.
 * HANYA berisi type/interface (type-only import) sehingga aman dipakai
 * oleh beberapa aplikasi tanpa dependensi runtime.
 */

/** Role pengguna aplikasi */
export type UserRole = 'admin' | 'karyawan';

/** Data user yang aman dikirim ke klien (tanpa password hash) */
export interface SafeUser {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

/** Payload JWT yang diterbitkan auth-service */
export interface JwtPayload {
  sub: number;
  email: string;
  name: string;
  role: UserRole;
}

/** Status keterlambatan absensi masuk */
export type AttendanceStatus = 'tepat_waktu' | 'terlambat';

/** Satu baris data absensi */
export interface AttendanceRecord {
  id: number;
  userId: number;
  workDate: string;
  clockIn: string | null;
  clockInPhoto: string | null;
  noteIn: string | null;
  clockOut: string | null;
  clockOutPhoto: string | null;
  noteOut: string | null;
  status: AttendanceStatus | null;
  workDuration: number | null;
}

/** Respon pagination standar */
export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/** Ringkasan statistik absensi bulanan */
export interface AttendanceSummary {
  hadir: number;
  tepatWaktu: number;
  terlambat: number;
  totalMenit: number;
  rataRataMenit: number;
}

/** Item grafik mingguan (7 hari terakhir) */
export interface WeeklyItem {
  date: string;
  dayLabel: string;
  menit: number;
  masuk: boolean;
}
