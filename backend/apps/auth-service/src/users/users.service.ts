import { Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import * as bcrypt from 'bcryptjs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, toSafeUser, SafeUser } from './user.entity';

interface ListUsersParams {
  search?: string;
  page?: number;
  limit?: number;
}

interface CreateUserParams {
  fullName: string;
  email: string;
  password: string;
  phone?: string | null;
  nip?: string | null;
  jabatan?: string | null;
  divisi?: string | null;
  tanggalMasuk?: string | null;
  role?: 'admin' | 'karyawan';
}

interface UpdateUserParams {
  id: number;
  fullName?: string;
  email?: string;
  phone?: string | null;
  nip?: string | null;
  jabatan?: string | null;
  divisi?: string | null;
  tanggalMasuk?: string | null;
  role?: 'admin' | 'karyawan';
  isActive?: boolean;
}

/**
 * UsersService - seluruh operasi CRUD tabel `users`.
 * Dipanggil oleh auth-controller (message pattern) atas permintaan gateway.
 */
@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  /** Ambil user + password hash (untuk verifikasi login / ganti password) */
  async findByEmailWithPassword(email: string): Promise<User | null> {
    return this.userRepo
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('LOWER(u.email) = LOWER(:email)', { email: email.trim() })
      .getOne();
  }

  async findById(id: number): Promise<User | null> {
    return this.userRepo.findOne({ where: { id } });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { email: email.trim().toLowerCase() } });
  }

  async findByNip(nip: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { nip: nip.trim() } });
  }

  async byIds(ids: number[]): Promise<SafeUser[]> {
    if (!ids || ids.length === 0) return [];
    const users = await this.userRepo.findByIds(ids);
    return users.map(toSafeUser);
  }

  async count(): Promise<number> {
    return this.userRepo.count();
  }

  async list(params: ListUsersParams): Promise<{
    items: SafeUser[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(params.limit) || 10));
    const search = (params.search || '').trim();

    const qb = this.userRepo.createQueryBuilder('u').orderBy('u.createdAt', 'DESC');

    if (search) {
      qb.andWhere(
        '(LOWER(u.fullName) LIKE :s OR LOWER(u.email) LIKE :s OR u.nip LIKE :s)',
        {
          s: `%${search.toLowerCase()}%`,
        },
      );
    }

    const [users, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      items: users.map(toSafeUser),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async create(params: CreateUserParams): Promise<SafeUser> {
    const email = params.email.trim().toLowerCase();
    const exists = await this.findByEmail(email);
    if (exists) {
      throw new RpcException({ code: 409, message: 'Email sudah terdaftar' });
    }
    const nip = params.nip?.trim() || null;
    if (nip) {
      const nipExist = await this.findByNip(nip);
      if (nipExist) {
        throw new RpcException({ code: 409, message: 'NIP sudah dipakai karyawan lain' });
      }
    }
    const user = this.userRepo.create({
      fullName: params.fullName.trim(),
      email,
      passwordHash: await bcrypt.hash(params.password, 10),
      phone: params.phone ?? null,
      nip,
      jabatan: params.jabatan?.trim() || null,
      divisi: params.divisi?.trim() || null,
      tanggalMasuk: params.tanggalMasuk || null,
      role: params.role === 'admin' ? 'admin' : 'karyawan',
      isActive: true,
    });
    const saved = await this.userRepo.save(user);
    return toSafeUser(saved);
  }

  async update(params: UpdateUserParams): Promise<SafeUser> {
    const user = await this.findById(params.id);
    if (!user) throw new RpcException({ code: 404, message: 'Karyawan tidak ditemukan' });

    if (params.email && params.email.trim().toLowerCase() !== user.email) {
      const exists = await this.findByEmail(params.email.trim().toLowerCase());
      if (exists) throw new RpcException({ code: 409, message: 'Email sudah dipakai karyawan lain' });
      user.email = params.email.trim().toLowerCase();
    }
    if (params.nip !== undefined) {
      const nip = params.nip?.trim() || null;
      if (nip && nip !== user.nip) {
        const nipExist = await this.findByNip(nip);
        if (nipExist) {
          throw new RpcException({ code: 409, message: 'NIP sudah dipakai karyawan lain' });
        }
      }
      user.nip = nip;
    }
    if (params.fullName) user.fullName = params.fullName.trim();
    if (params.phone !== undefined) user.phone = params.phone ?? null;
    if (params.jabatan !== undefined) user.jabatan = params.jabatan?.trim() || null;
    if (params.divisi !== undefined) user.divisi = params.divisi?.trim() || null;
    if (params.tanggalMasuk !== undefined) user.tanggalMasuk = params.tanggalMasuk || null;
    if (params.role) user.role = params.role;
    if (params.isActive !== undefined) user.isActive = params.isActive;

    const saved = await this.userRepo.save(user);
    return toSafeUser(saved);
  }

  async remove(id: number, actorId: number): Promise<{ success: boolean }> {
    if (id === actorId) {
      throw new RpcException({ code: 400, message: 'Tidak dapat menghapus akun sendiri' });
    }
    const user = await this.findById(id);
    if (!user) throw new RpcException({ code: 404, message: 'Karyawan tidak ditemukan' });
    await this.userRepo.delete(id);
    return { success: true };
  }

  async resetPassword(id: number, newPassword: string): Promise<{ success: boolean }> {
    const user = await this.findById(id);
    if (!user) throw new RpcException({ code: 404, message: 'Karyawan tidak ditemukan' });
    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await this.userRepo.save(user);
    return { success: true };
  }

  async updateProfile(userId: number, fullName: string, phone: string | null): Promise<SafeUser> {
    const user = await this.findById(userId);
    if (!user) throw new RpcException({ code: 404, message: 'User tidak ditemukan' });
    user.fullName = fullName.trim();
    user.phone = phone;
    const saved = await this.userRepo.save(user);
    return toSafeUser(saved);
  }

  async changePassword(
    userId: number,
    oldPassword: string,
    newPassword: string,
  ): Promise<{ success: boolean }> {
    const user = await this.findByEmailWithPassword(
      (await this.findById(userId))?.email ?? '',
    );
    if (!user) throw new RpcException({ code: 404, message: 'User tidak ditemukan' });
    const valid = await bcrypt.compare(oldPassword, user.passwordHash);
    if (!valid) {
      throw new RpcException({ code: 400, message: 'Password lama tidak sesuai' });
    }
    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await this.userRepo.save(user);
    return { success: true };
  }
}
