import {
  BadRequestException,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Query,
} from '@nestjs/common';
import { Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { Roles } from '../common/decorators';

interface AttendanceItem {
  id: number;
  userId: number;
  workDate: string;
  clockIn: string | null;
  clockInPhoto: string | null;
  noteIn: string | null;
  clockOut: string | null;
  clockOutPhoto: string | null;
  noteOut: string | null;
  status: 'tepat_waktu' | 'terlambat' | null;
  workDuration: number | null;
  /** menit keterlambatan dari jam mulai kerja (hanya bila status terlambat) */
  lateMinutes: number | null;
}

interface UserInfo {
  id: number;
  fullName: string;
  email: string;
  nip: string | null;
  jabatan: string | null;
  divisi: string | null;
  role: string;
  isActive: boolean;
}

interface HistoryResult {
  items: AttendanceItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface SummaryResult {
  hadir: number;
  tepatWaktu: number;
  terlambat: number;
  totalMenit: number;
  rataRataMenit: number;
}

/**
 * AdminController - kontrol absensi seluruh karyawan (VIEW ONLY).
 * Contoh pola BFF (Backend For Frontend): gateway menggabungkan data
 * dari auth-service (identitas karyawan) + attendance-service (absensi)
 * menjadi satu respon untuk halaman admin.
 *
 * Catatan: sesuai requirement HRD, admin HANYA dapat melihat data absensi
 * yang disubmit karyawan - tidak ada endpoint ubah/hapus absensi.
 * (Koreksi data absensi dilakukan langsung oleh tim IT lewat database.)
 */
@Controller('admin')
@Roles('admin')
export class AdminController {
  constructor(
    @Inject('AUTH_SERVICE') private readonly authClient: ClientProxy,
    @Inject('ATTENDANCE_SERVICE') private readonly attendanceClient: ClientProxy,
  ) {}

  /** Ringkasan hari ini + tabel absensi semua karyawan */
  @Get('overview')
  async overview() {
    const [usersResult, todayRecords] = await Promise.all([
      firstValueFrom(
        this.authClient.send(
          { cmd: 'users.list' },
          { search: '', page: 1, limit: 500 },
        ),
      ) as Promise<{ items: UserInfo[]; total: number }>,
      firstValueFrom(
        this.attendanceClient.send({ cmd: 'attendance.admin_today' }, {}),
      ) as Promise<AttendanceItem[]>,
    ]);

    const karyawan = (usersResult?.items || []).filter(
      (u) => (u as any).role === 'karyawan' && (u as any).isActive,
    );
    const sudahMasuk = todayRecords.filter((r) => r.clockIn);
    const sudahPulang = todayRecords.filter((r) => r.clockOut);
    const belumAbsen = karyawan.length - sudahMasuk.length;

    const nameMap = new Map<number, UserInfo>();
    for (const u of usersResult?.items || []) nameMap.set(u.id, u);

    const rows = todayRecords.map((r) => ({
      ...r,
      fullName: nameMap.get(r.userId)?.fullName || 'Tidak dikenal',
      email: nameMap.get(r.userId)?.email || '',
    }));

    return {
      tanggal: todayRecords[0]?.workDate || null,
      stats: {
        totalKaryawan: karyawan.length,
        sudahAbsen: sudahMasuk.length,
        sedangBekerja: sudahMasuk.length - sudahPulang.length,
        belumAbsen: belumAbsen < 0 ? 0 : belumAbsen,
      },
      items: rows,
    };
  }

  /**
   * Rekap absensi seluruh karyawan (view only) dengan mode periode.
   * Query:
   * - mode  : today (default) | 7d | 30d | all | manual
   * - start / end : rentang YYYY-MM-DD (untuk mode manual)
   * - date  : satu tanggal YYYY-MM-DD (mode manual bentuk lama)
   * Rentang preset (today/7d/30d) dihitung di server sesuai zona waktu
   * aplikasi (Asia/Jakarta) sehingga konsisten untuk semua klien.
   */
  @Get('attendances')
  async attendanceList(
    @Query('mode') mode?: string,
    @Query('date') date?: string,
    @Query('start') start?: string,
    @Query('end') end?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
    const MODES = ['today', '7d', '30d', 'all', 'manual'];
    const pad = (n: number) => String(n).padStart(2, '0');
    const toStr = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const shiftDays = (n: number) => {
      const d = new Date();
      d.setDate(d.getDate() + n);
      return toStr(d);
    };

    // validasi format tanggal bila diisi
    for (const v of [date, start, end]) {
      if (v && !DATE_RE.test(v)) {
        throw new BadRequestException('Format tanggal harus YYYY-MM-DD');
      }
    }

    // tentukan mode: parameter eksplisit, atau deteksi dari tanggal
    let m = (mode || '').trim();
    if (!MODES.includes(m)) {
      m = date || start || end ? 'manual' : 'today';
    }

    const payload: {
      date?: string;
      startDate?: string;
      endDate?: string;
      all?: boolean;
      page: number;
      limit: number;
    } = { page: Number(page) || 1, limit: Number(limit) || 20 };

    if (m === 'all') {
      payload.all = true;
    } else {
      let s: string;
      let e: string;
      if (m === 'today') {
        s = toStr(new Date());
        e = s;
      } else if (m === '7d') {
        s = shiftDays(-6);
        e = toStr(new Date());
      } else if (m === '30d') {
        s = shiftDays(-29);
        e = toStr(new Date());
      } else {
        // manual: start/end (atau date); sisi kosong mengikuti sisi terisi
        s = start || date || end || toStr(new Date());
        e = end || date || start || toStr(new Date());
        if (s > e) [s, e] = [e, s];
      }
      payload.startDate = s;
      payload.endDate = e;
    }

    const result = (await firstValueFrom(
      this.attendanceClient.send({ cmd: 'attendance.admin_list' }, payload),
    )) as {
      items: AttendanceItem[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
      startDate: string | null;
      endDate: string | null;
      stats: { total: number; masuk: number; pulang: number; bekerja: number };
    };

    const ids = [...new Set(result.items.map((r) => r.userId))];
    const users = ids.length
      ? ((await firstValueFrom(
          this.authClient.send({ cmd: 'users.by_ids' }, { ids }),
        )) as UserInfo[])
      : [];

    const nameMap = new Map<number, UserInfo>();
    for (const u of users) nameMap.set(u.id, u);

    return {
      ...result,
      mode: m,
      items: result.items.map((r) => {
        const u = nameMap.get(r.userId);
        return {
          ...r,
          fullName: u?.fullName || 'Tidak dikenal',
          email: u?.email || '',
          nip: u?.nip ?? null,
          jabatan: u?.jabatan ?? null,
          divisi: u?.divisi ?? null,
        };
      }),
    };
  }

  /**
   * Riwayat absensi LENGKAP satu karyawan (drill-down, view only).
   * Menggabungkan: identitas karyawan (auth-service) + riwayat & statistik
   * bulanan (attendance-service) dalam satu respon.
   */
  @Get('attendances/user/:userId')
  async userAttendanceHistory(
    @Param('userId', ParseIntPipe) userId: number,
    @Query('month') month?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const bulan = /^\d{4}-\d{2}$/.test(month || '') ? month : '';

    const [users, history, summary] = await Promise.all([
      firstValueFrom(
        this.authClient.send({ cmd: 'users.by_ids' }, { ids: [userId] }),
      ) as Promise<UserInfo[]>,
      firstValueFrom(
        this.attendanceClient.send(
          { cmd: 'attendance.admin_history' },
          { userId, month: bulan, page: Number(page) || 1, limit: Number(limit) || 10 },
        ),
      ) as Promise<HistoryResult>,
      firstValueFrom(
        this.attendanceClient.send(
          { cmd: 'attendance.summary' },
          { userId, month: bulan },
        ),
      ) as Promise<SummaryResult>,
    ]);

    const u = users?.[0];
    if (!u) {
      throw new NotFoundException('Karyawan tidak ditemukan');
    }

    return {
      user: {
        id: u.id,
        fullName: u.fullName,
        email: u.email,
        nip: u.nip ?? null,
        jabatan: u.jabatan ?? null,
        divisi: u.divisi ?? null,
        role: u.role,
        isActive: u.isActive,
      },
      summary,
      items: history.items,
      total: history.total,
      page: history.page,
      totalPages: history.totalPages,
    };
  }
}
