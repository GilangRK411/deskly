import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { Inject } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { CurrentUser, RequestUser } from '../common/decorators';

const MAX_PHOTO_BYTES = Number(process.env.MAX_PHOTO_SIZE_MB || 5) * 1024 * 1024;
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * Proxy presensi -> attendance-service.
 * Foto diterima sebagai multipart di gateway (memory storage),
 * lalu diteruskan ke service lewat TCP sebagai base64.
 */
@Controller('attendance')
export class AttendanceController {
  constructor(
    @Inject('ATTENDANCE_SERVICE') private readonly attendanceClient: ClientProxy,
  ) {}

  @Post('clock-in')
  @UseInterceptors(FileInterceptor('photo'))
  async clockIn(
    @CurrentUser() user: RequestUser,
    @Body() body: { note?: string },
    @UploadedFile() file: Express.Multer.File,
  ) {
    const photo = this.validatePhoto(file);
    const note = body?.note || undefined;
    return firstValueFrom(
      this.attendanceClient.send(
        { cmd: 'attendance.clock_in' },
        { userId: user.sub, photo, note },
      ),
    );
  }

  @Post('clock-out')
  @UseInterceptors(FileInterceptor('photo'))
  async clockOut(
    @CurrentUser() user: RequestUser,
    @Body() body: { note?: string },
    @UploadedFile() file: Express.Multer.File,
  ) {
    const photo = this.validatePhoto(file);
    const note = body?.note || undefined;
    return firstValueFrom(
      this.attendanceClient.send(
        { cmd: 'attendance.clock_out' },
        { userId: user.sub, photo, note },
      ),
    );
  }

  @Get('today')
  async today(@CurrentUser() user: RequestUser) {
    return firstValueFrom(
      this.attendanceClient.send({ cmd: 'attendance.today' }, { userId: user.sub }),
    );
  }

  @Get('history')
  async history(
    @CurrentUser() user: RequestUser,
    @Query('month') month?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return firstValueFrom(
      this.attendanceClient.send(
        { cmd: 'attendance.history' },
        {
          userId: user.sub,
          month: month || '',
          page: Number(page) || 1,
          limit: Number(limit) || 10,
        },
      ),
    );
  }

  @Get('summary')
  async summary(@CurrentUser() user: RequestUser, @Query('month') month?: string) {
    return firstValueFrom(
      this.attendanceClient.send(
        { cmd: 'attendance.summary' },
        { userId: user.sub, month: month || '' },
      ),
    );
  }

  @Get('weekly')
  async weekly(@CurrentUser() user: RequestUser) {
    return firstValueFrom(
      this.attendanceClient.send({ cmd: 'attendance.weekly' }, { userId: user.sub }),
    );
  }

  /** Validasi file foto dari multipart (double-check di service) */
  private validatePhoto(file?: Express.Multer.File): { photoBase64: string; mimetype: string } {
    if (!file) {
      throw new BadRequestException('Foto absensi wajib diunggah');
    }
    if (!ALLOWED_MIME.includes(file.mimetype)) {
      throw new BadRequestException('Format foto harus JPG, PNG, atau WEBP');
    }
    if (file.size > MAX_PHOTO_BYTES) {
      throw new BadRequestException('Ukuran foto maksimal 5 MB');
    }
    return {
      photoBase64: file.buffer.toString('base64'),
      mimetype: file.mimetype,
    };
  }
}
