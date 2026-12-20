/**
 * Seed database `deskly` (idempoten - aman dijalankan berulang):
 * - Membuat database & tabel (users, attendances) bila belum ada
 * - 1 admin + 3 karyawan (password di-hash bcrypt) + data master
 * - Riwayat absensi 15 hari kerja TERAKHIR (Senin-Jumat, relatif terhadap
 *   tanggal hari ini - bukan tanggal tetap) sehingga mode "Hari Ini",
 *   "7 Hari Terakhir", dan "30 Hari Terakhir" di Monitoring admin selalu
 *   berisi data segar kapan pun seed dijalankan.
 * - Foto bukti dibuat otomatis dari scripts/seed-photos.json (base64).
 * - Tambahan: baris "sedang bekerja" untuk Siti hari ini (sudah absen masuk,
 *   belum pulang) agar Monitoring "Hari Ini" langsung terlihat hidup.
 *
 * Jalankan dari folder backend:
 *   npm run seed          -> tambah data (INSERT IGNORE, aman berulang)
 *   npm run seed:reset    -> kosongkan tabel attendances lalu seed ulang
 */
import { existsSync, readFileSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { createConnection } from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import 'dotenv/config';

const here = dirname(fileURLToPath(import.meta.url));
const uploadsDir = join(here, '..', 'uploads');
const RESET = process.argv.includes('--reset');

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

const CATATAN_MASUK = [
  'Daily standup tim produk',
  'Review kode frontend',
  'Perbaikan bug modul laporan',
  'Menyusun dokumen spesifikasi',
  'Kickstart sprint mingguan',
  'Analisis data pengguna',
  'Koordinasi dengan tim QA',
  'Riset teknologi baru',
];

const CATATAN_PULANG = [
  'Selesai review PR sore',
  'Laporan harian terkirim',
  'Deploy staging berhasil',
  'Dokumentasi API diperbarui',
  'Rapat evaluasi mingguan selesai',
  'Menyelesaikan task sprint',
  'Backup & monitoring OK',
  'Handover tugas ke rekan tim',
];

/** PRNG deterministik sederhana (mulberry32) - hasil sama untuk seed yang sama */
function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pad = (n) => String(n).padStart(2, '0');
const dateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** 15 hari kerja (Senin-Jumat) terakhir SEBELUM hari ini, urut lama -> baru */
function hariKerjaTerakhir(jumlah = 15) {
  const hasil = [];
  const d = new Date(); // hari ini (zona waktu server = Asia/Jakarta)
  while (hasil.length < jumlah) {
    d.setDate(d.getDate() - 1);
    const hari = d.getDay();
    if (hari !== 0 && hari !== 6) hasil.push(dateStr(d));
  }
  return hasil.reverse();
}

/** Buat data absensi 3 karyawan untuk tanggal-tanggal kerja tersebut */
function buatJadwal() {
  const rand = mulberry32(20261219);
  const baris = [];
  for (const akun of AKUN.filter((a) => a.role === 'karyawan')) {
    hariKerjaTerakhir().forEach((tgl, idx) => {
      // ~20% terlambat (masuk setelah 08:00), sisanya tepat waktu
      const telat = rand() < 0.2;
      const jamIn = telat
        ? `08:${pad(Math.floor(rand() * 26) + 3)}:${pad(Math.floor(rand() * 50) + 10)}`
        : `07:${pad(Math.floor(rand() * 24) + 35)}:${pad(Math.floor(rand() * 50) + 10)}`;
      const jamOut = `1${rand() < 0.5 ? 6 : 7}:${pad(Math.floor(rand() * 24) + 35)}:${pad(Math.floor(rand() * 50) + 10)}`;

      const [hI, mI, sI] = jamIn.split(':').map(Number);
      const [hO, mO, sO] = jamOut.split(':').map(Number);
      const durasi = (hO * 60 + mO) - (hI * 60 + mI) + Math.round((sO - sI) / 60);

      const fIn = `seed_in_${akun.prefix}_${tgl}.jpg`;
      const fOut = `seed_out_${akun.prefix}_${tgl}.jpg`;
      baris.push({
        prefix: akun.prefix,
        work_date: tgl,
        clock_in: `${tgl} ${jamIn}`,
        clock_out: `${tgl} ${jamOut}`,
        clock_in_photo: fIn,
        clock_out_photo: fOut,
        note_in: CATATAN_MASUK[Math.floor(rand() * CATATAN_MASUK.length)],
        note_out: CATATAN_PULANG[Math.floor(rand() * CATATAN_PULANG.length)],
        status: telat ? 'terlambat' : 'tepat_waktu',
        work_duration: durasi,
      });
    });
  }

  // Baris "hari ini": Siti sudah absen masuk (belum pulang) supaya mode
  // "Hari Ini" di Monitoring admin langsung menampilkan data. Gunakan
  // budi/andi untuk mencoba absen masuk, dan siti untuk absen pulang.
  const hariIni = dateStr(new Date());
  baris.push({
    prefix: 'siti',
    work_date: hariIni,
    clock_in: `${hariIni} 07:52:10`,
    clock_out: null,
    clock_in_photo: `seed_in_siti_${hariIni}.jpg`,
    clock_out_photo: null,
    note_in: 'WFH dari rumah',
    note_out: null,
    status: 'tepat_waktu',
    work_duration: null,
  });

  return baris;
}

/** Tulis foto bukti (base64 dari seed-photos.json) bila belum ada di uploads/ */
function siapkanFoto(jadwal) {
  const fotoMap = JSON.parse(readFileSync(join(here, 'seed-photos.json'), 'utf-8'));
  let dibuat = 0;
  for (const a of jadwal) {
    for (const [file, key] of [
      [a.clock_in_photo, `in_${a.prefix}`],
      [a.clock_out_photo, `out_${a.prefix}`],
    ]) {
      if (file && !existsSync(join(uploadsDir, file))) {
        writeFileSync(join(uploadsDir, file), Buffer.from(fotoMap[key], 'base64'));
        dibuat++;
      }
    }
  }
  return dibuat;
}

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

  if (RESET) {
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    await conn.query('TRUNCATE TABLE attendances');
    await conn.query('SET FOREIGN_KEY_CHECKS = 1');
    console.log('[reset] tabel attendances dikosongkan');
  }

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

  // 2) Buat jadwal dinamis (15 hari kerja terakhir + baris hari ini) & foto
  const jadwal = buatJadwal();
  const fotoBaru = siapkanFoto(jadwal);
  console.log(`[foto] ${fotoBaru} foto bukti ditulis ke uploads/ (basis seed-photos.json)`);

  // 3) Insert riwayat absensi (INSERT IGNORE -> idempoten per user+tanggal)
  let inserted = 0;
  for (const a of jadwal) {
    const [res] = await conn.execute(
      `INSERT IGNORE INTO attendances
        (user_id, work_date, clock_in, clock_in_photo, note_in, clock_out, clock_out_photo, note_out, status, work_duration)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [idByPrefix[a.prefix], a.work_date, a.clock_in, a.clock_in_photo, a.note_in, a.clock_out, a.clock_out_photo, a.note_out, a.status, a.work_duration],
    );
    inserted += res.affectedRows;
  }
  console.log(`[attendances] ${inserted} baris baru ditambahkan (dari ${jadwal.length} jadwal, tanggal relatif hari ini)`);

  // 4) Tambahkan/pulihkan FOREIGN KEY bila belum ada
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

  const [minMax] = await conn.execute('SELECT MIN(work_date) AS tertua, MAX(work_date) AS terbaru FROM attendances');
  const [userCount] = await conn.execute('SELECT COUNT(*) AS n FROM users');
  const [attCount] = await conn.execute('SELECT COUNT(*) AS n FROM attendances');
  const iso = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '-');
  console.log(`\nSeed selesai di database "${DB.database}". users=${userCount[0].n}, attendances=${attCount[0].n}`);
  console.log(`Rentang absensi: ${iso(minMax[0].tertua)} s/d ${iso(minMax[0].terbaru)} (15 hari kerja terakhir + hari ini)`);
  console.log('Login demo: admin@absensi.id / Admin#123  |  budi@absensi.id / Karyawan#123');
  console.log('Catatan: Siti sudah "absen masuk" hari ini (belum pulang) - gunakan budi/andi untuk demo absen masuk.');

  await conn.end();
}

main().catch((e) => {
  console.error('Seed gagal:', e.message);
  process.exit(1);
});
