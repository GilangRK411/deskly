import { IsIn, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

/** Validasi bersama field data master karyawan (boleh kosong) */
const NIP_PATTERN = /^[A-Za-z0-9-]{3,20}$/;
const TANGGAL_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** DTO tambah karyawan (admin) */
export class CreateUserDto {
  @IsString()
  @MinLength(3, { message: 'Nama lengkap minimal 3 karakter' })
  @MaxLength(100)
  fullName!: string;

  @Matches(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, { message: 'Format email tidak valid' })
  email!: string;

  @IsString()
  @MinLength(6, { message: 'Password minimal 6 karakter' })
  password!: string;

  @IsOptional()
  @Matches(/^[0-9+\-\s]{6,20}$/, { message: 'Format nomor telepon tidak valid' })
  phone?: string | null;

  @IsOptional()
  @Matches(NIP_PATTERN, { message: 'NIP 3-20 karakter (huruf, angka, tanda hubung)' })
  nip?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100, { message: 'Jabatan maksimal 100 karakter' })
  jabatan?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100, { message: 'Divisi maksimal 100 karakter' })
  divisi?: string | null;

  @IsOptional()
  @Matches(TANGGAL_PATTERN, { message: 'Format tanggal masuk harus YYYY-MM-DD' })
  tanggalMasuk?: string | null;

  @IsIn(['admin', 'karyawan'], { message: 'Role harus admin atau karyawan' })
  role!: 'admin' | 'karyawan';
}

/** DTO ubah data karyawan (admin) */
export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  fullName?: string;

  @IsOptional()
  @Matches(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, { message: 'Format email tidak valid' })
  email?: string;

  @IsOptional()
  @Matches(/^[0-9+\-\s]{6,20}$/, { message: 'Format nomor telepon tidak valid' })
  phone?: string | null;

  @IsOptional()
  @Matches(NIP_PATTERN, { message: 'NIP 3-20 karakter (huruf, angka, tanda hubung)' })
  nip?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100, { message: 'Jabatan maksimal 100 karakter' })
  jabatan?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100, { message: 'Divisi maksimal 100 karakter' })
  divisi?: string | null;

  @IsOptional()
  @Matches(TANGGAL_PATTERN, { message: 'Format tanggal masuk harus YYYY-MM-DD' })
  tanggalMasuk?: string | null;

  @IsOptional()
  @IsIn(['admin', 'karyawan'])
  role?: 'admin' | 'karyawan';

  @IsOptional()
  @IsIn([true, false, 1, 0])
  isActive?: boolean;
}

/** DTO reset password karyawan (admin) */
export class ResetPasswordDto {
  @IsString()
  @MinLength(6, { message: 'Password baru minimal 6 karakter' })
  newPassword!: string;
}
