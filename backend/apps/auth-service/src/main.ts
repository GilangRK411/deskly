import 'dotenv/config';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Transport } from '@nestjs/microservices';
import { AppModule } from './app.module';

/**
 * AUTH SERVICE (microservice)
 * Domain: identitas & manajemen pengguna.
 * TIDAK mengekspos HTTP sama sekali - hanya berkomunikasi
 * lewat TCP transport dengan API Gateway.
 */
async function bootstrap(): Promise<void> {
  const port = Number(process.env.AUTH_SERVICE_PORT || 3001);
  const host = process.env.AUTH_SERVICE_HOST || '127.0.0.1';

  const app = await NestFactory.createMicroservice(AppModule, {
    transport: Transport.TCP,
    options: { host, port },
  });

  await app.listen();
  console.log(`[auth-service] berjalan pada TCP ${host}:${port}`);
}

bootstrap();
