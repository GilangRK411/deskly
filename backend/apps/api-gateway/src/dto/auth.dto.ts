import { IsEmail, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

/** DTO login */
export class LoginDto {
  @IsEmail({}, { message: 'Format email tidak valid' })
  email!: string;

  @IsString()
  @MinLength(6, { message: 'Password minimal 6 karakter' })
  password!: string;
}

/** DTO update profil sendiri */
export class UpdateProfileDto {
  @IsString()
  @MinLength(3, { message: 'Nama lengkap minimal 3 karakter' })
  @MaxLength(100)
  fullName!: string;

  @IsOptional()
  @Matches(/^[0-9+\-\s]{6,20}$/, { message: 'Format nomor telepon tidak valid' })
  phone?: string | null;
}

/** DTO ganti password sendiri */
export class ChangePasswordDto {
  @IsString()
  @MinLength(6, { message: 'Password minimal 6 karakter' })
  oldPassword!: string;

  @IsString()
  @MinLength(6, { message: 'Password baru minimal 6 karakter' })
  newPassword!: string;
}
