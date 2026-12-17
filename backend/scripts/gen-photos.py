#!/usr/bin/env python3
"""
Generator foto placeholder untuk data seed absensi.
Menghasilkan foto bukti absensi (mirip selfie WFH) + manifest JSON
yang dipakai scripts/seed.mjs untuk insert ke database.
Output:
  - backend/uploads/seed_*.jpg
  - /tmp/seed-manifest.json
"""
import json
import os
import random
from datetime import date, timedelta, datetime

random.seed(2026)

try:
    from PIL import Image, ImageDraw, ImageFilter, ImageFont
except ImportError:
    print("PIL tidak tersedia"); raise SystemExit(1)

UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "..", "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

HARI = {0: "Senin", 1: "Selasa", 2: "Rabu", 3: "Kamis", 4: "Jumat", 5: "Sabtu", 6: "Minggu"}
BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]

KARYAWAN = [
    {"prefix": "budi", "nama": "Budi Santoso"},
    {"prefix": "siti", "nama": "Siti Rahmawati"},
    {"prefix": "andi", "nama": "Andi Wijaya"},
]

CATATAN_MASUK = [
    "Daily standup tim produk",
    "Review kode frontend",
    "Perbaikan bug modul laporan",
    "Menyusun dokumen spesifikasi",
    "Kickstart sprint mingguan",
    "Analisis data pengguna",
    "Koordinasi dengan tim QA",
    "Riset teknologi baru",
]

CATATAN_PULANG = [
    "Selesai review PR sore",
    "Laporan harian terkirim",
    "Deploy staging berhasil",
    "Dokumentasi API diperbarui",
    "Rapat evaluasi mingguan selesai",
    "Menyelesaikan task sprint",
    "Backup & monitoring OK",
    "Handover tugas ke rekan tim",
]

def font(size, bold=False):
    paths = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    ]
    for p in paths:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    try:
        return ImageFont.load_default(size=size)
    except TypeError:
        return ImageFont.load_default()

def buat_foto(filename, nama, tanggal, jam, tipe):
    """Buat satu foto placeholder: gradient + siluet orang + label bawah."""
    W, H = 480, 360
    img = Image.new("RGB", (W, H))
    # gradient vertikal
    if tipe == "in":
        c1, c2 = (16, 185, 129), (5, 46, 54)      # emerald
    else:
        c1, c2 = (99, 102, 241), (76, 29, 149)    # indigo-violet
    for y in range(H):
        r = int(c1[0] + (c2[0] - c1[0]) * y / H)
        g = int(c1[1] + (c2[1] - c1[1]) * y / H)
        b = int(c1[2] + (c2[2] - c1[2]) * y / H)
        ImageDraw.Draw(img).line([(0, y), (W, y)], fill=(r, g, b))

    # lingkaran cahaya lembut di kanan atas
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    od.ellipse([W - 190, -120, W + 130, 200], fill=(255, 255, 255, 34))
    overlay = overlay.filter(ImageFilter.GaussianBlur(6))
    img = Image.alpha_composite(img.convert("RGBA"), overlay)

    # siluet "orang selfie" (kepala + bahu)
    od = ImageDraw.Draw(img)
    cx, cy = W // 2, H - 40
    od.ellipse([cx - 52, cy - 205, cx + 52, cy - 101], fill=(12, 24, 32, 235))   # kepala
    od.ellipse([cx - 118, cy - 100, cx + 118, cy + 90], fill=(12, 24, 32, 235))  # bahu

    # strip label bawah
    od.rectangle([0, H - 74, W, H], fill=(8, 12, 18, 216))
    d = ImageDraw.Draw(img)
    f_small = font(15)
    f_bold = font(19, bold=True)
    label = "ABSENSI MASUK WFH" if tipe == "in" else "ABSENSI PULANG WFH"
    tgl_fmt = f"{HARI[tanggal.weekday()]}, {tanggal.day:02d} {BULAN[tanggal.month - 1]} {tanggal.year}"
    d.text((18, H - 66), label, font=f_bold, fill=(255, 255, 255))
    d.text((18, H - 42), f"{nama} - {tgl_fmt}", font=f_small, fill=(214, 226, 235))
    d.text((18, H - 22), f"{jam} WIB - Bukti sedang bekerja dari rumah", font=f_small, fill=(150, 170, 185))

    img.convert("RGB").save(os.path.join(UPLOAD_DIR, filename), "JPEG", quality=82)
    return filename

def main():
    hari_ini = date.today()
    manifest = {"users": [], "attendances": []}

    # tanggal kerja: 21 hari terakhir (min hari ini), Senin-Jumat saja
    tanggal_kerja = []
    for i in range(21, 0, -1):
        d = hari_ini - timedelta(days=i)
        if d.weekday() < 5:
            tanggal_kerja.append(d)

    for u in KARYAWAN:
        manifest["users"].append({
            "prefix": u["prefix"], "nama": u["nama"],
        })
        for d in tanggal_kerja:
            # 80% tepat waktu (masuk sebelum 08:00), 20% terlambat
            telat = random.random() < 0.2
            if telat:
                m = random.randint(3, 28)
                jam_in = f"08:{m:02d}:{random.randint(10, 59):02d}"
            else:
                jam_in = f"07:{random.randint(35, 59):02d}:{random.randint(10, 59):02d}"
            jam_out = f"1{random.choice([6, 7])}:{random.randint(35, 59):02d}:{random.randint(10, 59):02d}"

            dt_in = datetime.strptime(f"{d.isoformat()} {jam_in}", "%Y-%m-%d %H:%M:%S")
            dt_out = datetime.strptime(f"{d.isoformat()} {jam_out}", "%Y-%m-%d %H:%M:%S")
            durasi = int((dt_out - dt_in).total_seconds() // 60)

            f_in = f"seed_in_{u['prefix']}_{d.isoformat()}.jpg"
            f_out = f"seed_out_{u['prefix']}_{d.isoformat()}.jpg"
            buat_foto(f_in, u["nama"], d, jam_in, "in")
            buat_foto(f_out, u["nama"], d, jam_out, "out")

            manifest["attendances"].append({
                "prefix": u["prefix"],
                "work_date": d.isoformat(),
                "clock_in": f"{d.isoformat()} {jam_in}",
                "clock_out": f"{d.isoformat()} {jam_out}",
                "clock_in_photo": f_in,
                "clock_out_photo": f_out,
                "note_in": random.choice(CATATAN_MASUK),
                "note_out": random.choice(CATATAN_PULANG),
                "status": "terlambat" if telat else "tepat_waktu",
                "work_duration": durasi,
            })

    with open("/tmp/seed-manifest.json", "w") as f:
        json.dump(manifest, f, indent=1)

    print(f"Selesai: {len(tanggal_kerja)} hari kerja x {len(KARYAWAN)} karyawan = {len(manifest['attendances'])} baris absensi")
    print(f"Foto dibuat di: {os.path.abspath(UPLOAD_DIR)}")

if __name__ == "__main__":
    main()
