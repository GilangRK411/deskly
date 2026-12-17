import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { IS_PUBLIC_KEY, RequestUser } from '../decorators';

/**
 * JwtAuthGuard - global. Semua route wajib Bearer token kecuali @Public().
 * Token diterbitkan auth-service dan diverifikasi di gateway
 * (shared secret) - microservice tidak perlu tahu HTTP sama sekali.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest();
    const authHeader: string | undefined = request.headers['authorization'];

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Token akses tidak ditemukan. Silakan login kembali.');
    }

    const token = authHeader.slice(7);
    try {
      const payload = await this.jwtService.verifyAsync<RequestUser>(token);
      request.user = payload;
      return true;
    } catch {
      throw new UnauthorizedException('Sesi telah kedaluwarsa. Silakan login kembali.');
    }
  }
}
