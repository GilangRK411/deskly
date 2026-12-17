import { SetMetadata, createParamDecorator, ExecutionContext } from '@nestjs/common';

/** Tandai route sebagai publik (tanpa JWT) - mis. login */
export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/** Role yang diizinkan mengakses route */
export const ROLES_KEY = 'roles';
export const Roles = (...roles: Array<'admin' | 'karyawan'>) =>
  SetMetadata(ROLES_KEY, roles);

/** Ambil payload JWT user dari request (diisi oleh JwtAuthGuard) */
export interface RequestUser {
  sub: number;
  email: string;
  name: string;
  role: 'admin' | 'karyawan';
}

export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): RequestUser => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);
