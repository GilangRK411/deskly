import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { UsersService } from './users.service';
import { SafeUser } from './user.entity';

/**
 * UsersController - message handler (TCP) untuk operasi users.
 * Semua request datang dari API Gateway.
 */
@Controller()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @MessagePattern({ cmd: 'users.list' })
  list(@Payload() payload: { search?: string; page?: number; limit?: number }) {
    return this.usersService.list(payload || {});
  }

  @MessagePattern({ cmd: 'users.by_ids' })
  byIds(@Payload() payload: { ids: number[] }): Promise<SafeUser[]> {
    return this.usersService.byIds(payload?.ids || []);
  }

  @MessagePattern({ cmd: 'users.count' })
  count(): Promise<number> {
    return this.usersService.count();
  }

  @MessagePattern({ cmd: 'users.create' })
  create(
    @Payload()
    payload: {
      fullName: string;
      email: string;
      password: string;
      phone?: string | null;
      nip?: string | null;
      jabatan?: string | null;
      divisi?: string | null;
      tanggalMasuk?: string | null;
      role?: 'admin' | 'karyawan';
    },
  ) {
    return this.usersService.create(payload);
  }

  @MessagePattern({ cmd: 'users.update' })
  update(
    @Payload()
    payload: {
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
    },
  ) {
    return this.usersService.update(payload);
  }

  @MessagePattern({ cmd: 'users.delete' })
  remove(@Payload() payload: { id: number; actorId: number }) {
    return this.usersService.remove(payload.id, payload.actorId);
  }

  @MessagePattern({ cmd: 'users.reset_password' })
  resetPassword(@Payload() payload: { id: number; newPassword: string }) {
    return this.usersService.resetPassword(payload.id, payload.newPassword);
  }
}
