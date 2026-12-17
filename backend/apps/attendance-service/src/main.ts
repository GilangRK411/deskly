import 'dotenv/config';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Transport } from '@nestjs/microservices';
import { AppModule } from './app.module';

/**
 * ATTENDANCE SERVICE (microservice)
 * Domain: presensi/absensi karyawan (clock-in, clock-out, foto bukti,
 * riwayat, statistik, rekap admin).
 * TIDAK mengekspos HTTP - hanya TCP transport dengan API Gateway.
 */
async function bootstrap(): Promise<void> {
  const port = Number(process.env.ATTENDANCE_SERVICE_PORT || 3002);
  const host = process.env.ATTENDANCE_SERVICE_HOST || '127.0.0.1';

  const app = await NestFactory.createMicroservice(AppModule, {
    transport: Transport.TCP,
    options: { host, port },
  });

  await app.listen();
  console.log(`[attendance-service] berjalan pada TCP ${host}:${port}`);
}

bootstrap();
