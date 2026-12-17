import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Attendance } from './attendance/attendance.entity';
import { AttendanceModule } from './attendance/attendance.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env' }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql' as const,
        host: config.get<string>('DB_HOST', '127.0.0.1'),
        port: config.get<number>('DB_PORT', 3306),
        username: config.get<string>('DB_USER'),
        password: config.get<string>('DB_PASS'),
        database: config.get<string>('DB_NAME'),
        entities: [Attendance],
        synchronize: true, // dev: sinkronisasi skema otomatis dari entity
        timezone: '+07:00', // simpan & ambil DATETIME sebagai waktu WIB
        // koneksi lokal tanpa TLS: izinkan retrieval public key utk caching_sha2_password
        extra: { allowPublicKeyRetrieval: true },
        logging: false,
      }),
    }),
    AttendanceModule,
  ],
})
export class AppModule {}
