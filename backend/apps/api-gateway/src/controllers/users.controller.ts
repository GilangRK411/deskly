import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { Roles, CurrentUser, RequestUser } from '../common/decorators';
import { CreateUserDto, UpdateUserDto, ResetPasswordDto } from '../dto/users.dto';

/** CRUD manajemen karyawan (khusus admin) -> auth-service */
@Controller('users')
@Roles('admin')
export class UsersController {
  constructor(@Inject('AUTH_SERVICE') private readonly authClient: ClientProxy) {}

  @Get()
  async list(
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return firstValueFrom(
      this.authClient.send(
        { cmd: 'users.list' },
        { search: search || '', page: Number(page) || 1, limit: Number(limit) || 10 },
      ),
    );
  }

  @Post()
  async create(@Body() dto: CreateUserDto) {
    return firstValueFrom(this.authClient.send({ cmd: 'users.create' }, dto));
  }

  @Put(':id')
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateUserDto) {
    return firstValueFrom(this.authClient.send({ cmd: 'users.update' }, { id, ...dto }));
  }

  @Patch(':id/password')
  async resetPassword(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ResetPasswordDto,
  ) {
    return firstValueFrom(
      this.authClient.send(
        { cmd: 'users.reset_password' },
        { id, newPassword: dto.newPassword },
      ),
    );
  }

  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: RequestUser) {
    return firstValueFrom(
      this.authClient.send({ cmd: 'users.delete' }, { id, actorId: user.sub }),
    );
  }
}
