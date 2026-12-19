import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

/**
 * Entity tabel `users` - dimiliki oleh auth-service.
 * Password hash tidak pernah di-select secara default (select: false).
 */
@Entity('users')
@Index('uq_users_email', ['email'], { unique: true })
@Index('uq_users_nip', ['nip'], { unique: true })
export class User {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id: number;

  @Column({ name: 'full_name', type: 'varchar', length: 100 })
  fullName: string;

  @Column({ type: 'varchar', length: 150 })
  email: string;

  @Column({ name: 'password_hash', type: 'varchar', length: 255, select: false })
  passwordHash: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string | null;

  /** Data master karyawan (boleh kosong, unik bila diisi) */
  @Column({ type: 'varchar', length: 20, nullable: true })
  nip: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  jabatan: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  divisi: string | null;

  @Column({ name: 'tanggal_masuk', type: 'date', nullable: true })
  tanggalMasuk: string | null;

  @Column({ type: 'enum', enum: ['admin', 'karyawan'], default: 'karyawan' })
  role: 'admin' | 'karyawan';

  @Column({ name: 'is_active', type: 'tinyint', width: 1, default: 1 })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

/** Bentuk aman user untuk dikirim keluar service */
export interface SafeUser {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  nip: string | null;
  jabatan: string | null;
  divisi: string | null;
  tanggalMasuk: string | null;
  role: 'admin' | 'karyawan';
  isActive: boolean;
  createdAt: string;
}

export function toSafeUser(user: User): SafeUser {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone ?? null,
    nip: user.nip ?? null,
    jabatan: user.jabatan ?? null,
    divisi: user.divisi ?? null,
    tanggalMasuk: user.tanggalMasuk ?? null,
    role: user.role,
    isActive: !!user.isActive,
    createdAt: user.createdAt instanceof Date ? user.createdAt.toISOString() : String(user.createdAt),
  };
}
