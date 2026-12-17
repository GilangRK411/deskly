import { Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import { toSafeUser } from '../users/user.entity';

interface LoginResult {
  accessToken: string;
  user: ReturnType<typeof toSafeUser>;
}

/**
 * AuthService - proses login & penerbitan JWT.
 * Gateway memverifikasi token dengan secret yang sama.
 */
@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async login(email: string, password: string): Promise<LoginResult> {
    const user = await this.usersService.findByEmailWithPassword(email || '');
    if (!user || !user.isActive) {
      throw new RpcException({ code: 401, message: 'Email atau password salah' });
    }
    const valid = await bcrypt.compare(password || '', user.passwordHash);
    if (!valid) {
      throw new RpcException({ code: 401, message: 'Email atau password salah' });
    }

    const payload = { sub: user.id, email: user.email, name: user.fullName, role: user.role };
    return {
      accessToken: this.jwtService.sign(payload),
      user: toSafeUser(user),
    };
  }

  /** Verifikasi token (dipakai gateway melalui pattern ini bila perlu) */
  async verifyToken(token: string) {
    try {
      return this.jwtService.verify(token);
    } catch {
      throw new RpcException({ code: 401, message: 'Token tidak valid' });
    }
  }
}
