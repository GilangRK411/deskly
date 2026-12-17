import {
  Body,
  Controller,
  Get,
  HttpCode,
  Put,
  Post,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { Inject } from '@nestjs/common';
import { LoginDto, UpdateProfileDto, ChangePasswordDto } from '../dto/auth.dto';
import { Public, CurrentUser, RequestUser } from '../common/decorators';

/** Proxy autentikasi & profil -> auth-service */
@Controller('auth')
export class AuthController {
  constructor(@Inject('AUTH_SERVICE') private readonly authClient: ClientProxy) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  @UsePipes(new ValidationPipe({ transform: true }))
  async login(@Body() dto: LoginDto) {
    return firstValueFrom(this.authClient.send({ cmd: 'auth.login' }, dto));
  }

  @Get('me')
  async me(@CurrentUser() user: RequestUser) {
    return firstValueFrom(this.authClient.send({ cmd: 'auth.me' }, { userId: user.sub }));
  }

  @Put('me')
  async updateProfile(@CurrentUser() user: RequestUser, @Body() dto: UpdateProfileDto) {
    return firstValueFrom(
      this.authClient.send(
        { cmd: 'auth.update_profile' },
        { userId: user.sub, fullName: dto.fullName, phone: dto.phone ?? null },
      ),
    );
  }

  @Put('me/password')
  async changePassword(@CurrentUser() user: RequestUser, @Body() dto: ChangePasswordDto) {
    return firstValueFrom(
      this.authClient.send(
        { cmd: 'auth.change_password' },
        { userId: user.sub, oldPassword: dto.oldPassword, newPassword: dto.newPassword },
      ),
    );
  }
}
