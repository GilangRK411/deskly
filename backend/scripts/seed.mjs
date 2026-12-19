/**
 * Seed database `deskly` (idempoten - aman dijalankan berulang):
 * - Membuat database & tabel (users, attendances) bila belum ada
 * - 1 admin + 3 karyawan (password di-hash bcrypt)
 * - Riwayat absensi 3 minggu terakhir (hari kerja saja) dari
 *   scripts/seed-manifest.json (foto pendamping tersedia di uploads/)
 * - Menambahkan FOREIGN KEY attendances.user_id -> users.id
 *
 * Jalankan dari folder backend: npm run seed
 */
import { existsSync, readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { createConnection } from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import 'dotenv/config';

const here = dirname(fileURLToPath(import.meta.url));
const uploadsDir = join(here, '..', 'uploads');

const DB = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  database: process.env.DB_NAME || 'deskly',
};

const AKUN = [
  {
    prefix: 'admin', nama: 'Dewi Lestari', email: 'admin@absensi.id', password: 'Admin#123', role: 'admin', phone: '0812-1000-0001',
    nip: 'EMP-001', jabatan: 'HR Manager', divisi: 'Human Resources', tanggalMasuk: '2023-01-09',
  },
  {
    prefix: 'budi', nama: 'Budi Santoso', email: 'budi@absensi.id', password: 'Karyawan#123', role: 'karyawan', phone: '0812-1000-0002',
    nip: 'EMP-002', jabatan: 'Frontend Developer', divisi: 'Teknologi', tanggalMasuk: '2023-03-15',
  },
  {
    prefix: 'siti', nama: 'Siti Rahmawati', email: 'siti@absensi.id', password: 'Karyawan#123', role: 'karyawan', phone: '0812-1000-0003',
    nip: 'EMP-003', jabatan: 'UI/UX Designer', divisi: 'Produk', tanggalMasuk: '2023-06-01',
  },
  {
    prefix: 'andi', nama: 'Andi Wijaya', email: 'andi@absensi.id', password: 'Karyawan#123', role: 'karyawan', phone: '0812-1000-0004',
    nip: 'EMP-004', jabatan: 'Backend Developer', divisi: 'Teknologi', tanggalMasuk: '2024-01-08',
  },
];

/** Buat database bila belum ada (koneksi tanpa memilih database dulu). */
async function ensureDatabase() {
  const conn = await createConnection({
    host: DB.host,
    port: DB.port,
    user: DB.user,
    password: DB.password,
  });
  await conn.query(
    `CREATE DATABASE IF NOT EXISTS \`${DB.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  );
  await conn.end();
  console.log(`[db] database "${DB.database}" siap`);
}

/** Buat tabel bila belum ada (skema identik dengan entity TypeORM). */
async function ensureTables(conn) {
  await conn.query(`
    CREATE TABLE IF NOT EXISTS \`users\` (
      \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
      \`full_name\` VARCHAR(100) NOT NULL,
      \`email\` VARCHAR(150) NOT NULL,
      \`password_hash\` VARCHAR(255) NOT NULL,
      \`phone\` VARCHAR(20) NULL,
      \`nip\` VARCHAR(20) NULL,
      \`jabatan\` VARCHAR(100) NULL,
      \`divisi\` VARCHAR(100) NULL,
      \`tanggal_masuk\` DATE NULL,
      \`role\` ENUM('admin','karyawan') NOT NULL DEFAULT 'karyawan',
      \`is_active\` TINYINT(1) NOT NULL DEFAULT 1,
      \`created_at\` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
      \`updated_at\` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
      PRIMARY KEY (\`id\`),
      UNIQUE INDEX \`uq_users_email\` (\`email\`),
      UNIQUE INDEX \`uq_users_nip\` (\`nip\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  await conn.query(`
    CREATE TABLE IF NOT EXISTS \`attendances\` (
      \`id\` INT UNSIGNED NOT NULL AUTO_INCREMENT,
      \`user_id\` INT UNSIGNED NOT NULL,
      \`work_date\` DATE NOT NULL,
      \`clock_in\` DATETIME(6) NULL,
      \`clock_in_photo\` VARCHAR(255) NULL,
      \`note_in\` VARCHAR(255) NULL,
      \`clock_out\` DATETIME(6) NULL,
      \`clock_out_photo\` VARCHAR(255) NULL,
      \`note_out\` VARCHAR(255) NULL,
      \`status\` ENUM('tepat_waktu','terlambat') NULL,
      \`work_duration\` INT NULL,
      \`created_at\` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
      \`updated_at\` DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
      PRIMARY KEY (\`id\`),
      UNIQUE INDEX \`uq_attendance_user_date\` (\`user_id\`, \`work_date\`),
      INDEX \`idx_attendance_work_date\` (\`work_date\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  console.log('[tabel] users & attendances siap');
}

/** Tambahkan kolom bila belum ada (untuk database lama yang sudah terlanjur dibuat). */
async function ensureColumn(conn, table, column, ddl) {
  const [rows] = await conn.execute(
    `SELECT COUNT(*) AS n FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [DB.database, table, column],
  );
  if (rows[0].n === 0) {
    await conn.execute(`ALTER TABLE \`${table}\` ADD COLUMN ${ddl}`);
    console.log(`[skema] kolom ${table}.${column} ditambahkan`);
  }
}

/** Tambahkan unique index bila belum ada. */
async function ensureUniqueIndex(conn, table, indexName, column) {
  const [rows] = await conn.execute(
    `SELECT COUNT(*) AS n FROM information_schema.STATISTICS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND INDEX_NAME = ?`,
    [DB.database, table, indexName],
  );
  if (rows[0].n === 0) {
    await conn.execute(`ALTER TABLE \`${table}\` ADD UNIQUE INDEX \`${indexName}\` (\`${column}\`)`);
    console.log(`[skema] unique index ${indexName} ditambahkan`);
  }
}

async function main() {
  await ensureDatabase();
  const conn = await createConnection(DB);
  await ensureTables(conn);

  // pastikan kolom data master ada (database lama vs. skema baru)
  await ensureColumn(conn, 'users', 'nip', '`nip` VARCHAR(20) NULL');
  await ensureColumn(conn, 'users', 'jabatan', '`jabatan` VARCHAR(100) NULL');
  await ensureColumn(conn, 'users', 'divisi', '`divisi` VARCHAR(100) NULL');
  await ensureColumn(conn, 'users', 'tanggal_masuk', '`tanggal_masuk` DATE NULL');
  await ensureUniqueIndex(conn, 'users', 'uq_users_nip', 'nip');

  // 1) Insert users (idempoten via ON DUPLICATE KEY)
  const idByPrefix = {};
  for (const akun of AKUN) {
    const hash = await bcrypt.hash(akun.password, 10);
    await conn.execute(
      `INSERT INTO users (full_name, email, password_hash, phone, nip, jabatan, divisi, tanggal_masuk, role, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
       ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), password_hash = VALUES(password_hash),
         phone = VALUES(phone), nip = VALUES(nip), jabatan = VALUES(jabatan), divisi = VALUES(divisi),
         tanggal_masuk = VALUES(tanggal_masuk), role = VALUES(role)`,
      [akun.nama, akun.email, hash, akun.phone, akun.nip, akun.jabatan, akun.divisi, akun.tanggalMasuk, akun.role],
    );
    const [rows] = await conn.execute('SELECT id FROM users WHERE email = ?', [akun.email]);
    idByPrefix[akun.prefix] = rows[0].id;
    console.log(`[users] ${akun.email} (id=${rows[0].id}, role=${akun.role}, nip=${akun.nip})`);
  }

  // 2) Insert riwayat absensi dari manifest (INSERT IGNORE -> idempoten)
  const manifest = JSON.parse(readFileSync(join(here, 'seed-manifest.json'), 'utf-8'));
  let inserted = 0;
  let fotoHilang = 0;
  for (const a of manifest.attendances) {
    if (a.clock_in_photo && !existsSync(join(uploadsDir, a.clock_in_photo))) fotoHilang++;
    if (a.clock_out_photo && !existsSync(join(uploadsDir, a.clock_out_photo))) fotoHilang++;
    const [res] = await conn.execute(
      `INSERT IGNORE INTO attendances
        (user_id, work_date, clock_in, clock_in_photo, note_in, clock_out, clock_out_photo, note_out, status, work_duration)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [idByPrefix[a.prefix], a.work_date, a.clock_in, a.clock_in_photo, a.note_in, a.clock_out, a.clock_out_photo, a.note_out, a.status, a.work_duration],
    );
    inserted += res.affectedRows;
  }
  console.log(`[attendances] ${inserted} baris baru ditambahkan (dari ${manifest.attendances.length} manifest)`);
  if (fotoHilang > 0) {
    console.log(`[warning] ${fotoHilang} file foto seed tidak ditemukan di folder uploads/`);
  }

  // 3) Tambahkan/pulihkan FOREIGN KEY bila belum ada
  const [fk] = await conn.execute(
    `SELECT COUNT(*) AS n FROM information_schema.TABLE_CONSTRAINTS
     WHERE CONSTRAINT_SCHEMA = ? AND TABLE_NAME = 'attendances' AND CONSTRAINT_TYPE = 'FOREIGN KEY'`,
    [DB.database],
  );
  if (fk[0].n === 0) {
    await conn.execute(
      `ALTER TABLE attendances
       ADD CONSTRAINT fk_attendance_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE`,
    );
    console.log('[fk] FOREIGN KEY attendances.user_id -> users.id ditambahkan');
  } else {
    console.log('[fk] FOREIGN KEY sudah ada');
  }

  const [userCount] = await conn.execute('SELECT COUNT(*) AS n FROM users');
  const [attCount] = await conn.execute('SELECT COUNT(*) AS n FROM attendances');
  console.log(`\nSeed selesai di database "${DB.database}". users=${userCount[0].n}, attendances=${attCount[0].n}`);
  console.log('Login demo: admin@absensi.id / Admin#123  |  budi@absensi.id / Karyawan#123');

  await conn.end();
}

main().catch((e) => {
  console.error('Seed gagal:', e.message);
  process.exit(1);
});
