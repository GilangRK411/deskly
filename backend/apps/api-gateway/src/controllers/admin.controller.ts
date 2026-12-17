import {
  Controller,
  Delete,
  Get,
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
  role: string;
}

/**
 * AdminController - monitoring absensi seluruh karyawan.
 * Contoh pola BFF (Backend For Frontend): gateway menggabungkan data
 * dari auth-service (daftar karyawan) + attendance-service (absensi)
 * menjadi satu respon untuk halaman admin.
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

  /** Rekap absensi per tanggal (dengan nama karyawan) */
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
      items: result.items.map((r) => ({
        ...r,
        fullName: nameMap.get(r.userId)?.fullName || 'Tidak dikenal',
        email: nameMap.get(r.userId)?.email || '',
      })),
    };
  }

  /** Hapus data absensi (mis. data salah/karantina) */
  @Delete('attendances/:id')
  async removeAttendance(@Param('id', ParseIntPipe) id: number) {
    return firstValueFrom(this.attendanceClient.send({ cmd: 'attendance.delete' }, { id }));
  }
}
