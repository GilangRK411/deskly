import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

/**
 * Entity tabel `attendances` - dimiliki oleh attendance-service.
 * user_id merujuk ke users.id (domain auth-service) - integritas
 * dijaga lewat FOREIGN KEY yang ditambahkan oleh script seed.
 */
@Entity('attendances')
@Index('uq_attendance_user_date', ['userId', 'workDate'], { unique: true })
@Index('idx_attendance_work_date', ['workDate'])
export class Attendance {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id: number;

  @Column({ name: 'user_id', type: 'int', unsigned: true })
  userId: number;

  /** Tanggal kerja (bukan timestamp) - 1 baris per karyawan per hari */
  @Column({ name: 'work_date', type: 'date' })
  workDate: string;

  @Column({ name: 'clock_in', type: 'datetime', nullable: true })
  clockIn: Date | null;

  @Column({ name: 'clock_in_photo', type: 'varchar', length: 255, nullable: true })
  clockInPhoto: string | null;

  @Column({ name: 'note_in', type: 'varchar', length: 255, nullable: true })
  noteIn: string | null;

  @Column({ name: 'clock_out', type: 'datetime', nullable: true })
  clockOut: Date | null;

  @Column({ name: 'clock_out_photo', type: 'varchar', length: 255, nullable: true })
  clockOutPhoto: string | null;

  @Column({ name: 'note_out', type: 'varchar', length: 255, nullable: true })
  noteOut: string | null;

  @Column({ type: 'enum', enum: ['tepat_waktu', 'terlambat'], nullable: true })
  status: 'tepat_waktu' | 'terlambat' | null;

  /** Lama bekerja dalam menit - dihitung otomatis saat clock-out */
  @Column({ name: 'work_duration', type: 'int', nullable: true })
  workDuration: number | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

/** Bentuk record absensi yang dikirim ke klien (tanggal dalam format string) */
export interface AttendanceDto {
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
  /** Menit keterlambatan dari jam mulai kerja - hanya terisi bila status terlambat */
  lateMinutes: number | null;
}

export function toDto(a: Attendance): AttendanceDto {
  return {
    id: a.id,
    userId: a.userId,
    workDate: a.workDate,
    clockIn: a.clockIn ? toJakartaString(a.clockIn) : null,
    clockInPhoto: a.clockInPhoto,
    noteIn: a.noteIn,
    clockOut: a.clockOut ? toJakartaString(a.clockOut) : null,
    clockOutPhoto: a.clockOutPhoto,
    noteOut: a.noteOut,
    status: a.status,
    workDuration: a.workDuration,
    lateMinutes: hitungLateMinutes(a),
  };
}

/**
 * Menit keterlambatan dari jam mulai kerja (WORK_START_HOUR, default 08:00).
 * Hanya dihitung untuk status terlambat; dibulatkan ke atas minimal 1 menit
 * (jam 08:00:30 -> 1 menit, 08:15:10 -> 16 menit).
 */
function hitungLateMinutes(a: Attendance): number | null {
  if (a.status !== 'terlambat' || !a.clockIn) return null;
  const mulai = new Date(a.clockIn);
  mulai.setHours(Number(process.env.WORK_START_HOUR || 8), 0, 0, 0);
  return Math.max(1, Math.ceil((a.clockIn.getTime() - mulai.getTime()) / 60000));
}

/** Format Date -> 'YYYY-MM-DD HH:mm:ss' (string waktu lokal proses = WIB) */
function toJakartaString(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}
