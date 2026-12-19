#!/usr/bin/env python3
"""
Regenerasi foto bukti absensi persis sesuai scripts/seed-manifest.json
(dipakai setelah folder uploads/ terhapus/ter-reset).
Menggambar ulang foto yang SAMA (deterministik) untuk tanggal yang sama,
sehingga cocok dengan baris attendances yang sudah ada di database.

Jalankan dari folder backend: python3 scripts/regen-photos.py
"""
import json
import os
import importlib.util
from datetime import datetime

HERE = os.path.dirname(os.path.abspath(__file__))
UPLOAD_DIR = os.path.join(HERE, "..", "uploads")
MANIFEST = os.path.join(HERE, "seed-manifest.json")
GEN_PHOTOS = os.path.join(HERE, "gen-photos.py")

# muat fungsi buat_foto dari gen-photos.py (nama file mengandung tanda hubung)
spec = importlib.util.spec_from_file_location("gen_photos", GEN_PHOTOS)
gp = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gp)

NAMA = {u["prefix"]: u["nama"] for u in gp.KARYAWAN}


def main():
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    with open(MANIFEST) as f:
        manifest = json.load(f)

    dibuat = dilewati = 0
    for a in manifest["attendances"]:
        nama = NAMA[a["prefix"]]
        d = datetime.strptime(a["work_date"], "%Y-%m-%d").date()
        jam_in = a["clock_in"].split(" ")[1]
        jam_out = a["clock_out"].split(" ")[1]

        for jenis, filename, jam in (
            ("in", a["clock_in_photo"], jam_in),
            ("out", a["clock_out_photo"], jam_out),
        ):
            path = os.path.join(UPLOAD_DIR, filename)
            if os.path.exists(path):
                dilewati += 1
                continue
            gp.buat_foto(filename, nama, d, jam, jenis)
            dibuat += 1

    print(f"Foto dibuat: {dibuat}, sudah ada (dilewati): {dilewati}")
    print(f"Lokasi: {os.path.abspath(UPLOAD_DIR)}")


if __name__ == "__main__":
    main()
