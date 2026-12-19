import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AttendanceService } from './attendance.service';

/**
 * AttendanceController - message handler (TCP) untuk domain presensi.
 * Semua request datang dari API Gateway (sudah terautentikasi).
 */
@Controller()
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @MessagePattern({ cmd: 'attendance.clock_in' })
  clockIn(
    @Payload()
    payload: {
      userId: number;
      photo: { photoBase64: string; mimetype: string };
      note?: string;
    },
  ) {
    return this.attendanceService.clockIn(payload);
  }

  @MessagePattern({ cmd: 'attendance.clock_out' })
  clockOut(
    @Payload()
    payload: {
      userId: number;
      photo: { photoBase64: string; mimetype: string };
      note?: string;
    },
  ) {
    return this.attendanceService.clockOut(payload);
  }

  @MessagePattern({ cmd: 'attendance.today' })
  today(@Payload() payload: { userId: number }) {
    return this.attendanceService.today(payload.userId);
  }

  @MessagePattern({ cmd: 'attendance.history' })
  history(
    @Payload() payload: { userId: number; month?: string; page?: number; limit?: number },
  ) {
    return this.attendanceService.history(payload || {});
  }

  @MessagePattern({ cmd: 'attendance.summary' })
  summary(@Payload() payload: { userId: number; month?: string }) {
    return this.attendanceService.summary(payload.userId, payload?.month);
  }

  @MessagePattern({ cmd: 'attendance.weekly' })
  weekly(@Payload() payload: { userId: number }) {
    return this.attendanceService.weekly(payload.userId);
  }

  @MessagePattern({ cmd: 'attendance.admin_today' })
  adminToday() {
    return this.attendanceService.adminToday();
  }

  @MessagePattern({ cmd: 'attendance.admin_list' })
  adminList(
    @Payload() payload: {
      date?: string;
      startDate?: string;
      endDate?: string;
      all?: boolean;
      page?: number;
      limit?: number;
    },
  ) {
    return this.attendanceService.adminList(payload || {});
  }

  @MessagePattern({ cmd: 'attendance.admin_history' })
  adminHistory(
    @Payload() payload: { userId: number; month?: string; page?: number; limit?: number },
  ) {
    return this.attendanceService.adminHistory(payload || {});
  }
}
