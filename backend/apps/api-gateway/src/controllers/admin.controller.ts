import {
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

  /** Rekap absensi per tanggal (dengan identitas karyawan) */
  @Get('attendances')
  async attendanceList(
    @Query('date') date?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const result = (await firstValueFrom(
      this.attendanceClient.send(
        { cmd: 'attendance.admin_list' },
        {
          date: date || '',
          page: Number(page) || 1,
          limit: Number(limit) || 20,
        },
      ),
    )) as { items: AttendanceItem[]; total: number; page: number; limit: number; totalPages: number; date: string };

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
