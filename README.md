# AbsensiKu — Aplikasi Absensi WFH Karyawan

Aplikasi web absensi untuk karyawan Work From Home: karyawan dapat **login**, melakukan **absen masuk & pulang** dengan **capture tanggal-waktu otomatis** dan **upload foto bukti** sedang bekerja dari rumah. Dilengkapi dashboard statistik, riwayat, serta panel admin untuk monitoring & manajemen karyawan.

## Stack Teknologi

| Layer | Teknologi |
|---|---|
| Backend | **NestJS 11** (TypeScript) — 3 aplikasi terpisah (monorepo) |
| Database | **MySQL 8.4** + TypeORM + mysql2 |
| Frontend | **React 18** + Vite 5 + Tailwind CSS 3 + React Router 6 + Axios |
| Auth | JWT (24 jam) + bcrypt, verifikasi di API Gateway |
| Komunikasi antar service | NestJS Microservices **TCP transport** |

## Arsitektur Microservices

```
Browser ──HTTP──► API GATEWAY (:3000)          ← satu-satunya pintu masuk
                   • JWT guard + role guard
                   • validasi DTO (class-validator)
                   • serve React build (SPA) + foto uploads
                   ├── TCP :3001 ─► AUTH SERVICE        (domain identitas)
                   │                 • login + JWT, profil, ganti password
                   │                 • CRUD users (admin)
                   └── TCP :3002 ─► ATTENDANCE SERVICE (domain presensi)
                                     • clock-in/out + simpan foto
                                     • riwayat, statistik, grafik mingguan
                                     • rekap & hapus data (admin)
                          │              │
                          └── MySQL 8.4 (deskly) ──┘
```

- Gateway memvalidasi token, lalu meneruskan payload ke service via pola message `{cmd: ...}`.
- Halaman admin memakai pola **BFF**: gateway menggabungkan data dari kedua service (mis. nama karyawan dari auth-service + record absensi dari attendance-service).
- Foto diterima gateway sebagai `multipart/form-data` (multer memory), diteruskan ke attendance-service sebagai base64, disimpan ke disk `backend/uploads/`, dan disajikan gateway lewat `/uploads/**`.

## Struktur Database

```sql
users        (id, full_name, email UNIQUE, password_hash bcrypt, phone,
              role ENUM('admin','karyawan'), is_active, created_at, updated_at)

attendances  (id, user_id FK→users ON DELETE CASCADE,
              work_date DATE,                       -- 1 baris/user/hari
              clock_in DATETIME, clock_in_photo, note_in,
              clock_out DATETIME, clock_out_photo, note_out,
              status ENUM('tepat_waktu','terlambat'),   -- masuk > 08:00 = terlambat
              work_duration INT (menit, dihitung otomatis),
              created_at, updated_at,
              UNIQUE(user_id, work_date))
```

## Struktur Folder

```
absensi-wfh/
├── backend/                          # NestJS monorepo
│   ├── apps/
│   │   ├── api-gateway/              # HTTP :3000 — guard, DTO, proxy, static
│   │   ├── auth-service/             # TCP :3001 — auth + users
│   │   └── attendance-service/       # TCP :3002 — presensi + foto
│   ├── libs/shared/                  # kontrak tipe lintas service
│   ├── scripts/
│   │   ├── gen-photos.py             # generator foto placeholder utk seed
│   │   └── seed.mjs                  # seeder user + riwayat + FK
│   ├── uploads/                      # storage foto absensi
│   └── .env                          # konfigurasi (DB, port, JWT, aturan)
├── frontend/                         # React 18 + Vite + Tailwind
│   └── src/
│       ├── api/                      # axios client + modul endpoint
│       ├── components/
│       │   ├── ui/                   # Button, Input, Select, Card, Badge,
│       │   │                         # Modal, ConfirmModal, Spinner, Avatar,
│       │   │                         # EmptyState, Pagination
│       │   ├── layout/               # Sidebar, Topbar, DashboardLayout
│       │   ├── routing/              # ProtectedRoute, AdminRoute
│       │   └── features/             # PhotoCaptureModal (kamera+upload),
│       │                             # PhotoLightbox, WeeklyChart, StatCard
│       ├── context/                  # AuthContext, ToastContext
│       ├── hooks/                    # useClock (jam live WIB)
│       ├── pages/                    # Login, Dashboard, Riwayat, Profil,
│       │   └── admin/                # AdminMonitoring, KelolaKaryawan
│       └── utils/format.js           # format tanggal/jam/durasi, badge status
└── README.md
```

## API Endpoints (prefix `/api`)

| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| POST | `/auth/login` | publik | login → JWT + data user |
| GET / PUT | `/auth/me` | login | profil / update profil |
| PUT | `/auth/me/password` | login | ganti password |
| POST | `/attendance/clock-in` | karyawan | multipart `photo` + `note` opsional |
| POST | `/attendance/clock-out` | karyawan | multipart `photo` + `note` opsional |
| GET | `/attendance/today` | karyawan | status absensi hari ini |
| GET | `/attendance/history?month=&page=&limit=` | karyawan | riwayat + pagination |
| GET | `/attendance/summary?month=` | karyawan | statistik bulanan |
| GET | `/attendance/weekly` | karyawan | data grafik 7 hari |
| GET / POST | `/users` | admin | daftar / tambah karyawan |
| PUT / PATCH / DELETE | `/users/:id` (+ `/password`) | admin | ubah / reset password / hapus |
| GET | `/admin/overview` | admin | ringkasan hari ini (BFF merge) |
| GET | `/admin/attendances?date=` | admin | rekap per tanggal |
| DELETE | `/admin/attendances/:id` | admin | hapus data absensi |

## Akun Demo

| Role | Email | Password |
|---|---|---|
| Admin | `admin@absensi.id` | `Admin#123` |
| Karyawan | `budi@absensi.id` | `Karyawan#123` |
| Karyawan | `siti@absensi.id` | `Karyawan#123` |
| Karyawan | `andi@absensi.id` | `Karyawan#123` |

## Cara Menjalankan di Komputermu

> Prasyarat: Node.js ≥ 20 dan MySQL berjalan di `127.0.0.1:3306`.

**1) Atur kredensial MySQL di `backend/.env`** (sudah disiapkan untuk akun `root`, database `deskly`):

```env
DB_USER=root
DB_PASS=            # ← masih kosong: isi dengan password MySQL root kamu
DB_NAME=deskly
```

**2) Backend (NestJS monorepo)**

```bash
cd backend
npm install
npm run build

# jalankan 3 service (3 terminal terpisah, atau tambahkan "&" di akhir tiap perintah)
npm run start:auth          # auth-service       - TCP :3001
npm run start:attendance    # attendance-service - TCP :3002
npm run start:gateway       # api-gateway        - HTTP :3000

npm run seed                # data demo: otomatis buat database `deskly`, tabel,
                            # akun demo, riwayat 3 minggu + foto bukti
```

> Skrip seed idempoten (aman dijalankan berulang) dan bisa juga dijalankan
> sebelum service dinyalakan — ia membuat database & tabelnya sendiri.

**3) Frontend (React + Vite)**

```bash
cd ../frontend
npm install
npm run build     # hasil build otomatis disajikan gateway di http://localhost:3000
# mode development: npm run dev  (Vite :5173, proxy /api & /uploads → :3000)
```

Buka `http://localhost:3000`, lalu login dengan akun demo di atas.

## Keamanan

- Password di-hash **bcrypt** (10 rounds), tidak pernah dikirim ke klien (`select: false`).
- Semua endpoint (kecuali login) wajib `Authorization: Bearer <JWT>`; endpoint admin dicek role.
- Validasi ganda foto (gateway + service): tipe JPG/PNG/WEBP, maks 5 MB, nama file acak.
- Query database selalu parameterized (TypeORM) — aman SQL injection.
- Zona waktu bisnis seragam **WIB** (`TZ=Asia/Jakarta` di backend, dayjs timezone di frontend).

## Catatan Teknis

- `synchronize: true` (TypeORM) dipakai untuk pembuatan skema di lingkungan dev; untuk produksi gunakan migrasi.
- FOREIGN KEY `attendances.user_id → users.id` ditambahkan/dipulihkan oleh script seed (aman dijalankan ulang kapan saja).
- Aturan bisnis dapat diatur via `.env`: `WORK_START_HOUR` (jam mulai kerja, default 8), `MAX_PHOTO_SIZE_MB`, `JWT_SECRET`, dll.
