import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { toSafeUser } from '../users/user.entity';

/**
 * AuthController - message handler (TCP) untuk autentikasi & profil.
 */
@Controller()
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly usersService: UsersService,
  ) {}

  @MessagePattern({ cmd: 'auth.login' })
  login(@Payload() payload: { email: string; password: string }) {
    return this.authService.login(payload?.email, payload?.password);
  }

  @MessagePattern({ cmd: 'auth.verify' })
  verify(@Payload() payload: { token: string }) {
    return this.authService.verifyToken(payload?.token);
  }

  @MessagePattern({ cmd: 'auth.me' })
  async me(@Payload() payload: { userId: number }) {
    const user = await this.usersService.findById(payload.userId);
    return user ? toSafeUser(user) : null;
  }

  @MessagePattern({ cmd: 'auth.update_profile' })
  updateProfile(
    @Payload() payload: { userId: number; fullName: string; phone: string | null },
  ) {
    return this.usersService.updateProfile(payload.userId, payload.fullName, payload.phone);
  }

  @MessagePattern({ cmd: 'auth.change_password' })
  changePassword(
    @Payload() payload: { userId: number; oldPassword: string; newPassword: string },
  ) {
    return this.usersService.changePassword(
      payload.userId,
      payload.oldPassword,
      payload.newPassword,
    );
  }
}
