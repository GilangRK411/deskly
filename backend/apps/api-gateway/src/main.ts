import 'dotenv/config';
import 'reflect-metadata';
import * as path from 'path';
import * as fs from 'fs';
import * as express from 'express';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

/**
 * API GATEWAY - satu-satunya pintu masuk (HTTP, port 3000).
 * - Validasi JWT + role di sini, lalu teruskan ke microservice via TCP.
 * - Menyajikan hasil build React (SPA) dan folder foto uploads.
 */
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableShutdownHooks();

  const port = Number(process.env.GATEWAY_PORT || 3000);

  // Static file & SPA fallback didaftarkan SEBELUM route Nest,
  // supaya dieksekusi lebih dulu (route Nest mengembalikan 404 untuk path asing).
  const expressApp = app.getHttpAdapter().getInstance() as express.Express;

  // 1) Foto absensi (dihasilkan attendance-service)
  const uploadDir = path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads');
  if (fs.existsSync(uploadDir)) {
    expressApp.use('/uploads', express.static(uploadDir, { maxAge: '1d' }));
  }

  // 2) SPA React hasil build (frontend/dist)
  const frontendDist = path.resolve(
    process.cwd(),
    process.env.FRONTEND_DIST || '../frontend/dist',
  );
  if (fs.existsSync(frontendDist)) {
    expressApp.use(express.static(frontendDist, { index: false, maxAge: '1h' }));

    const indexFile = path.join(frontendDist, 'index.html');
    // SPA fallback: semua GET non-API & non-file dikembalikan ke index.html
    expressApp.use((req: express.Request, res: express.Response, next: express.NextFunction) => {
      if (
        req.method === 'GET' &&
        !req.path.startsWith('/api') &&
        !req.path.startsWith('/uploads') &&
        !path.extname(req.path)
      ) {
        res.sendFile(indexFile);
        return;
      }
      next();
    });
  }

  // Register route Nest setelah static
  await app.init();

  await app.listen(port, '0.0.0.0');
  console.log(`[api-gateway] HTTP berjalan pada port ${port}`);
  console.log(`[api-gateway] static uploads: ${uploadDir}`);
  console.log(`[api-gateway] static frontend: ${frontendDist}`);
}

bootstrap();
