import { Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { Attendance, toDto, AttendanceDto } from './attendance.entity';

/** Whitelist tipe foto absensi yang diizinkan */
const ALLOWED_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export interface PhotoPayload {
  photoBase64: string;
  mimetype: string;
}

interface BasePayload {
  userId: number;
}

@Injectable()
export class AttendanceService {
  private readonly uploadDir: string;

  constructor(
    @InjectRepository(Attendance)
    private readonly repo: Repository<Attendance>,
  ) {
    // folder uploads relatif terhadap root backend (cwd saat start)
    this.uploadDir = path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads');
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  /** Simpan foto base64 ke disk, kembalikan nama file */
  private savePhoto(prefix: string, userId: number, photo: PhotoPayload): string {
    const ext = ALLOWED_MIME[photo?.mimetype];
    if (!ext) {
      throw new RpcException({
        code: 400,
        message: 'Format foto harus JPG, PNG, atau WEBP',
      });
    }
    const base64 = photo.photoBase64 || '';
    const buffer = Buffer.from(base64, 'base64');
    const maxBytes = Number(process.env.MAX_PHOTO_SIZE_MB || 5) * 1024 * 1024;
    if (buffer.length === 0) {
      throw new RpcException({ code: 400, message: 'Foto absensi wajib diunggah' });
    }
    if (buffer.length > maxBytes) {
      throw new RpcException({ code: 413, message: 'Ukuran foto maksimal 5 MB' });
    }
    const filename = `${prefix}_${userId}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`;
    fs.writeFileSync(path.join(this.uploadDir, filename), buffer);
    return filename;
  }

  /** Tanggal hari ini (WIB, sesuai TZ proses) dalam format YYYY-MM-DD */
  private todayString(): string {
    const p = (n: number) => String(n).padStart(2, '0');
    const now = new Date();
    return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
  }

  // ==================== ABSEN MASUK ====================
  async clockIn(payload: BasePayload & { photo: PhotoPayload; note?: string }): Promise<AttendanceDto> {
    const today = this.todayString();

    const existing = await this.repo.findOne({
      where: { userId: payload.userId, workDate: today },
    });
    if (existing) {
      throw new RpcException({ code: 409, message: 'Anda sudah absen masuk hari ini' });
    }

    const now = new Date();
    const workStartHour = Number(process.env.WORK_START_HOUR || 8);
    const status: 'tepat_waktu' | 'terlambat' =
      now.getHours() < workStartHour ? 'tepat_waktu' : 'terlambat';

    const filename = this.savePhoto('in', payload.userId, payload.photo);

    const record = this.repo.create({
      userId: payload.userId,
      workDate: today,
      clockIn: now,
      clockInPhoto: filename,
      noteIn: payload.note?.slice(0, 255) || null,
      status,
      workDuration: null,
    });
    const saved = await this.repo.save(record);
    return toDto(saved);
  }

  // ==================== ABSEN PULANG ====================
  async clockOut(payload: BasePayload & { photo: PhotoPayload; note?: string }): Promise<AttendanceDto> {
    const today = this.todayString();

    const record = await this.repo.findOne({
      where: { userId: payload.userId, workDate: today },
    });
    if (!record) {
      throw new RpcException({ code: 404, message: 'Anda belum absen masuk hari ini' });
    }
    if (record.clockOut) {
      throw new RpcException({ code: 409, message: 'Anda sudah absen pulang hari ini' });
    }

    const now = new Date();
    const clockInTime = record.clockIn ? record.clockIn.getTime() : now.getTime();
    const durationMinutes = Math.max(0, Math.round((now.getTime() - clockInTime) / 60000));
    const filename = this.savePhoto('out', payload.userId, payload.photo);

    record.clockOut = now;
    record.clockOutPhoto = filename;
    record.noteOut = payload.note?.slice(0, 255) || null;
    record.workDuration = durationMinutes;

    const saved = await this.repo.save(record);
    return toDto(saved);
  }

  // ==================== STATUS HARI INI ====================
  async today(userId: number): Promise<AttendanceDto | null> {
    const record = await this.repo.findOne({
      where: { userId, workDate: this.todayString() },
    });
    return record ? toDto(record) : null;
  }

  // ==================== RIWAYAT (PAGINATED) ====================
  async history(payload: BasePayload & { month?: string; page?: number; limit?: number }) {
    const page = Math.max(1, Number(payload.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(payload.limit) || 10));
    const month = /^\d{4}-\d{2}$/.test(payload.month || '') ? payload.month : null;

    const qb = this.repo
      .createQueryBuilder('a')
      .where('a.userId = :userId', { userId: payload.userId })
      .orderBy('a.workDate', 'DESC');

    if (month) {
      qb.andWhere('a.workDate LIKE :m', { m: `${month}%` });
    }

    const [records, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      items: records.map(toDto),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  // ==================== STATISTIK BULANAN ====================
  async summary(userId: number, month?: string): Promise<{
    hadir: number;
    tepatWaktu: number;
    terlambat: number;
    totalMenit: number;
    rataRataMenit: number;
  }> {
    const m = /^\d{4}-\d{2}$/.test(month || '') ? month : this.todayString().slice(0, 7);

    const rows = await this.repo
      .createQueryBuilder('a')
      .select('a.status', 'status')
      .addSelect('COUNT(*)', 'cnt')
      .addSelect('COALESCE(SUM(a.work_duration), 0)', 'totalMenit')
      .where('a.userId = :userId', { userId })
      .andWhere('a.work_date LIKE :m', { m: `${m}%` })
      .groupBy('a.status')
      .getRawMany();

    let hadir = 0;
    let tepatWaktu = 0;
    let terlambat = 0;
    let totalMenit = 0;

    for (const r of rows as Array<{ status: string; cnt: string; totalMenit: string }>) {
      const cnt = Number(r.cnt);
      const menit = Number(r.totalMenit);
      hadir += cnt;
      totalMenit += menit;
      if (r.status === 'tepat_waktu') tepatWaktu += cnt;
      if (r.status === 'terlambat') terlambat += cnt;
    }

    return {
      hadir,
      tepatWaktu,
      terlambat,
      totalMenit,
      rataRataMenit: hadir > 0 ? Math.round(totalMenit / hadir) : 0,
    };
  }

  // ==================== GRAFIK 7 HARI TERAKHIR ====================
  async weekly(userId: number): Promise<
    Array<{ date: string; dayLabel: string; menit: number; masuk: boolean }>
  > {
    const days: Array<{ date: string; dayLabel: string; menit: number; masuk: boolean }> = [];
    const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    const p = (n: number) => String(n).padStart(2, '0');

    const dates: string[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const ds = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
      dates.push(ds);
      days.push({ date: ds, dayLabel: dayNames[d.getDay()], menit: 0, masuk: false });
    }

    const records = await this.repo
      .createQueryBuilder('a')
      .where('a.userId = :userId', { userId })
      .andWhere('a.workDate IN (:...dates)', { dates })
      .getMany();

    for (const rec of records) {
      const item = days.find((d) => d.date === rec.workDate);
      if (item) {
        item.masuk = true;
        if (rec.workDuration != null) {
          item.menit = rec.workDuration;
        } else if (rec.clockIn) {
          // belum absen pulang -> durasi berjalan sampai sekarang
          item.menit = Math.max(
            0,
            Math.round((Date.now() - rec.clockIn.getTime()) / 60000),
          );
        }
      }
    }
    return days;
  }

  // ==================== REKAP ADMIN ====================
  async adminToday(): Promise<AttendanceDto[]> {
    const records = await this.repo
      .createQueryBuilder('a')
      .where('a.workDate = :today', { today: this.todayString() })
      .orderBy('a.clockIn', 'ASC')
      .getMany();
    return records.map(toDto);
  }

  /**
   * Rekap absensi seluruh karyawan untuk admin HRD (view only).
   * Mendukung mode periode:
   * - all=true              -> seluruh data tanpa filter tanggal
   * - startDate/endDate     -> rentang tanggal (kosong satu sisi -> pakai sisi lain)
   * - date                  -> satu tanggal (kompatibilitas versi lama)
   * - tanpa keduanya        -> default hari ini
   * Diurutkan dari tanggal terbaru; dilengkapi statistik seluruh periode
   * (bukan hanya halaman aktif).
   */
  async adminList(payload: {
    date?: string;
    startDate?: string;
    endDate?: string;
    all?: boolean;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, Number(payload.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(payload.limit) || 20));
    const isValid = (d?: string) => /^\d{4}-\d{2}-\d{2}$/.test(d || '');

    // tentukan rentang tanggal
    let startDate: string | null = null;
    let endDate: string | null = null;
    if (payload.all !== true) {
      if (isValid(payload.startDate) || isValid(payload.endDate)) {
        startDate = isValid(payload.startDate) ? (payload.startDate as string) : (payload.endDate as string);
        endDate = isValid(payload.endDate) ? (payload.endDate as string) : (payload.startDate as string);
        if (startDate > endDate) [startDate, endDate] = [endDate, startDate];
      } else if (isValid(payload.date)) {
        startDate = payload.date as string;
        endDate = payload.date as string;
      } else {
        startDate = this.todayString();
        endDate = startDate;
      }
    }

    const qb = this.repo
      .createQueryBuilder('a')
      .orderBy('a.workDate', 'DESC')
      .addOrderBy('a.clockIn', 'ASC');
    if (startDate) {
      qb.where('a.workDate >= :start AND a.workDate <= :end', { start: startDate, end: endDate });
    }

    const [records, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    // statistik agregat seluruh periode (bukan hanya halaman aktif)
    const statsQb = this.repo
      .createQueryBuilder('a')
      .select('COUNT(*)', 'total')
      .addSelect('COALESCE(SUM(a.clock_in IS NOT NULL), 0)', 'masuk')
      .addSelect('COALESCE(SUM(a.clock_out IS NOT NULL), 0)', 'pulang');
    if (startDate) {
      statsQb.where('a.workDate >= :start AND a.workDate <= :end', { start: startDate, end: endDate });
    }
    const statRows = (await statsQb.getRawMany()) as Array<{ total: string; masuk: string; pulang: string }>;
    const st = statRows[0] || { total: '0', masuk: '0', pulang: '0' };
    const masuk = Number(st.masuk);
    const pulang = Number(st.pulang);

    return {
      items: records.map(toDto),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      startDate, // null ketika mode "semua"
      endDate,
      stats: {
        total: Number(st.total),
        masuk,
        pulang,
        bekerja: Math.max(0, masuk - pulang),
      },
    };
  }

  /**
   * Riwayat absensi satu karyawan untuk admin HRD (kontrol view-only):
   * filter opsional per bulan, urut terbaru, dipaginasi.
   */
  async adminHistory(payload: { userId: number; month?: string; page?: number; limit?: number }) {
    const page = Math.max(1, Number(payload.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(payload.limit) || 10));
    const month = /^\d{4}-\d{2}$/.test(payload.month || '') ? payload.month : null;

    const qb = this.repo
      .createQueryBuilder('a')
      .where('a.userId = :userId', { userId: payload.userId })
      .orderBy('a.workDate', 'DESC');

    if (month) {
      qb.andWhere('a.workDate LIKE :m', { m: `${month}%` });
    }

    const [records, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      items: records.map(toDto),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }
}
