import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, Upload, LogIn, LogOut, ImageUp, ScanFace } from 'lucide-react';
import Modal from '../ui/Modal.jsx';
import Button from '../ui/Button.jsx';
import Spinner from '../ui/Spinner.jsx';
import { useToast } from '../../context/ToastContext.jsx';

/**
 * face-api.js (Tiny Face Detector ~192KB, model di public/models) dimuat
 * lazy saat modal pertama kali dibuka. Promise di-cache di level modul
 * agar model cukup dimuat satu kali selama halaman hidup.
 */
let modelPromise = null;
function muatModelDeteksi() {
  if (!modelPromise) {
    modelPromise = import('@vladmandic/face-api')
      .then(async (faceapi) => {
        await faceapi.nets.tinyFaceDetector.loadFromUri('/models');
        return faceapi;
      })
      .catch((err) => {
        modelPromise = null; // izinkan percobaan ulang
        throw err;
      });
  }
  return modelPromise;
}

/** Apakah pusat kotak wajah berada di area bingkai panduan (area tengah frame) */
const pusatDalamBingkai = (box, vw, vh) => {
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  return cx > vw * 0.2 && cx < vw * 0.8 && cy > vh * 0.1 && cy < vh * 0.9;
};

/**
 * PhotoCaptureModal - komponen absen dengan foto bukti + VERIFIKASI WAJAH:
 * 1. Kamera aktif otomatis, deteksi wajah berjalan realtime (Tiny Face Detector)
 * 2. Tombol "Ambil Foto" hanya aktif bila wajah manusia terdeteksi di bingkai
 * 3. Foto hasil capture diverifikasi ulang — gagal wajah -> minta ulangi
 * 4. Fallback upload file juga diverifikasi wajahnya
 * 5. Preview foto + catatan kegiatan -> kirim
 *
 * props: mode='in'|'out', open, onClose, onSubmit(file, note) -> Promise
 */
export default function PhotoCaptureModal({ mode, open, onClose, onSubmit }) {
  const isIn = mode === 'in';
  const toast = useToast();

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);

  const [fase, setFase] = useState('kamera'); // 'kamera' | 'preview'
  const [kameraError, setKameraError] = useState(null);
  const [menyalakanKamera, setMenyalakanKamera] = useState(false);
  const [foto, setFoto] = useState(null); // { file, url }
  const [catatan, setCatatan] = useState('');
  const [mengirim, setMengirim] = useState(false);

  // === state verifikasi wajah ===
  const [faceapi, setFaceapi] = useState(null); // modul face-api (lazy)
  const [modelGagal, setModelGagal] = useState(false);
  const [wajahTerdeteksi, setWajahTerdeteksi] = useState(false); // status live
  const [memeriksa, setMemeriksa] = useState(false); // verifikasi foto capture/upload

  const deteksiOptsRef = useRef(null);

  // matikan kamera saat modal ditutup / komponen unmount
  const stopKamera = useCallback(() => {
    streamRef.current?.getTracks()?.forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const reset = useCallback(() => {
    stopKamera();
    setFase('kamera');
    setFoto(null);
    setCatatan('');
    setKameraError(null);
    setMengirim(false);
    setWajahTerdeteksi(false);
    setMemeriksa(false);
  }, [stopKamera]);

  useEffect(() => {
    if (!open) reset();
  }, [open, reset]);

  // muat model deteksi wajah saat modal dibuka (sekali)
  useEffect(() => {
    if (!open || faceapi) return;
    muatModelDeteksi()
      .then((m) => {
        setFaceapi(m);
        setModelGagal(false);
      })
      .catch(() => setModelGagal(true));
  }, [open, faceapi]);

  useEffect(() => {
    if (faceapi) deteksiOptsRef.current = new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 });
  }, [faceapi]);

  // nyalakan kamera saat fase kamera
  useEffect(() => {
    if (!open || fase !== 'kamera') return;
    let batal = false;
    setMenyalakanKamera(true);
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 } }, audio: false })
      .then((stream) => {
        if (batal) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
        setKameraError(null);
      })
      .catch((err) => {
        if (!batal) {
          setKameraError(
            err?.name === 'NotAllowedError'
              ? 'Akses kamera ditolak. Silakan izinkan kamera pada browser, atau gunakan unggah foto.'
              : 'Kamera tidak tersedia di perangkat ini. Gunakan unggah foto.',
          );
        }
      })
      .finally(() => {
        if (!batal) setMenyalakanKamera(false);
      });
    return () => {
      batal = true;
    };
  }, [open, fase]);

  // loop deteksi wajah realtime (berjalan selama fase kamera aktif)
  useEffect(() => {
    if (!open || fase !== 'kamera' || kameraError || !faceapi) return;
    let hidup = true;
    let sibuk = false;

    const tick = async () => {
      if (!hidup) return;
      const video = videoRef.current;
      if (video && video.videoWidth > 0 && !sibuk && deteksiOptsRef.current) {
        sibuk = true;
        try {
          const det = await faceapi.detectSingleFace(video, deteksiOptsRef.current);
          setWajahTerdeteksi(!!det && pusatDalamBingkai(det.box, video.videoWidth, video.videoHeight));
        } catch {
          /* lewati frame yang gagal */
        } finally {
          sibuk = false;
        }
      }
      if (hidup) setTimeout(tick, 350);
    };
    tick();

    return () => {
      hidup = false;
    };
  }, [open, fase, kameraError, faceapi]);

  // berhenti kamera ketika pindah ke preview
  useEffect(() => {
    if (fase === 'preview') stopKamera();
  }, [fase, stopKamera]);

  /** Ambil frame dari video -> verifikasi wajah -> File JPEG */
  const ambilFoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    // efek cermin agar sesuai pratinjau
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0);

    setMemeriksa(true);
    canvas.toBlob(
      async (blob) => {
        // verifikasi ulang: pastikan wajah benar-benar ada pada foto yang diambil
        try {
          const det = deteksiOptsRef.current
            ? await faceapi.detectSingleFace(canvas, deteksiOptsRef.current)
            : null;
          if (!det) {
            toast.error('Wajah tidak terdeteksi pada foto. Posisikan wajah di dalam bingkai lalu ulangi.');
            setMemeriksa(false);
            return;
          }
        } catch {
          toast.error('Gagal memverifikasi foto. Silakan ulangi.');
          setMemeriksa(false);
          return;
        }
        if (blob) {
          setFoto({ file: new File([blob], `absen-${mode}.jpg`, { type: 'image/jpeg' }), url: canvas.toDataURL('image/jpeg', 0.9) });
          setFase('preview');
        }
        setMemeriksa(false);
      },
      'image/jpeg',
      0.92,
    );
  };

  /** Pilih file dari galeri -> verifikasi wajah -> preview */
  const pilihFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Format foto harus JPG, PNG, atau WEBP');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Ukuran foto maksimal 5 MB');
      e.target.value = '';
      return;
    }
    setMemeriksa(true);
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = async () => {
      try {
        const det = deteksiOptsRef.current ? await faceapi.detectSingleFace(img, deteksiOptsRef.current) : null;
        if (!det) {
          toast.error('Wajah tidak terdeteksi pada foto. Pilih foto yang menampilkan wajah Anda.');
          URL.revokeObjectURL(url);
          setMemeriksa(false);
          return;
        }
        setFoto({ file, url });
        setFase('preview');
      } catch {
        toast.error('Gagal memverifikasi foto. Silakan pilih ulang.');
        URL.revokeObjectURL(url);
      } finally {
        setMemeriksa(false);
        e.target.value = '';
      }
    };
    img.onerror = () => {
      toast.error('File tidak dapat dibaca sebagai gambar.');
      URL.revokeObjectURL(url);
      setMemeriksa(false);
      e.target.value = '';
    };
    img.src = url;
  };

  const kirim = async () => {
    if (!foto?.file) return;
    setMengirim(true);
    try {
      await onSubmit(foto.file, catatan.trim() || undefined);
      onClose();
    } catch {
      // pesan error sudah ditampilkan toast di halaman pemanggil
    } finally {
      setMengirim(false);
    }
  };

  const judul = isIn ? 'Absen Masuk' : 'Absen Pulang';
  const warna = isIn ? 'emerald' : 'rose';

  // status deteksi untuk chip UI
  const statusChip = modelGagal
    ? { teks: 'Gagal memuat verifikasi wajah — muat ulang halaman', warna: 'bg-rose-500/90' }
    : !faceapi
      ? { teks: 'Menyiapkan verifikasi wajah...', warna: 'bg-amber-500/90' }
      : wajahTerdeteksi
        ? { teks: 'Wajah terdeteksi — siap ambil foto', warna: 'bg-emerald-500/90' }
        : { teks: 'Wajah tidak terdeteksi — posisikan wajah di dalam bingkai', warna: 'bg-rose-500/90' };

  const tombolSiap = !!faceapi && wajahTerdeteksi && !modelGagal && !kameraError && !menyalakanKamera && !memeriksa;

  return (
    <Modal
      open={open}
      onClose={mengirim ? () => {} : onClose}
      title={judul}
      subtitle="Foto digunakan sebagai bukti Anda sedang bekerja dari rumah"
      size="lg"
      footer={
        fase === 'preview' ? (
          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => setFase('kamera')} disabled={mengirim} icon={RefreshCw}>
              Ambil Ulang
            </Button>
            <Button variant={isIn ? 'success' : 'danger'} onClick={kirim} loading={mengirim} icon={isIn ? LogIn : LogOut}>
              {mengirim ? 'Mengirim...' : `Kirim ${judul}`}
            </Button>
          </div>
        ) : undefined
      }
    >
      {fase === 'kamera' ? (
        <div>
          {/* area kamera + bingkai panduan wajah */}
          <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-slate-900">
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className="h-full w-full scale-x-[-1] object-cover"
            />

            {/* bingkai panduan wajah (oval, seperti foto profil) */}
            {!kameraError && (
              <div
                className={`pointer-events-none absolute left-1/2 top-1/2 h-[74%] w-[52%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border-[3px] transition-colors duration-300 ${
                  wajahTerdeteksi ? 'border-emerald-400/90 shadow-[0_0_40px_rgba(16,185,129,0.25)]' : 'border-white/70'
                }`}
              />
            )}

            {/* chip status deteksi wajah */}
            {!kameraError && (
              <div
                className={`absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[11px] font-bold text-white shadow-lg backdrop-blur ${statusChip.warna}`}
              >
                {faceapi && !modelGagal ? (
                  <ScanFace size={13} className="shrink-0" />
                ) : (
                  <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-white/80" />
                )}
                {statusChip.teks}
              </div>
            )}

            {menyalakanKamera && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-900/85">
                <Spinner size={30} />
                <p className="text-xs font-medium text-slate-300">Menyalakan kamera...</p>
              </div>
            )}
            {kameraError && !menyalakanKamera && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-900/85 px-8 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-700 text-slate-300">
                  <ImageUp size={22} />
                </div>
                <p className="text-xs leading-relaxed text-slate-300">{kameraError}</p>
              </div>
            )}
          </div>

          {/* aksi */}
          <div className="mt-4 flex flex-col items-center gap-3">
            <Button
              variant={isIn ? 'success' : 'danger'}
              size="lg"
              onClick={ambilFoto}
              icon={Camera}
              disabled={!tombolSiap}
              className="w-full sm:w-auto"
            >
              {memeriksa ? 'Memeriksa foto...' : 'Ambil Foto'}
            </Button>
            <p className="text-center text-xs leading-relaxed text-slate-400">
              Foto hanya dapat diambil ketika wajah Anda terdeteksi di dalam bingkai.
              <br className="hidden sm:block" /> atau{' '}
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={memeriksa || modelGagal}
                className="font-semibold text-brand-600 underline-offset-2 hover:underline disabled:opacity-50"
              >
                unggah foto dari perangkat
              </button>
            </p>
            <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pilihFile} />
          </div>
        </div>
      ) : (
        <div>
          {/* pratinjau foto */}
          <div className="relative overflow-hidden rounded-xl border border-slate-200">
            <img src={foto?.url} alt="Pratinjau foto absensi" className="aspect-video w-full object-cover" />
            <span className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-white ${isIn ? 'bg-emerald-600' : 'bg-rose-600'}`}>
              Bukti {isIn ? 'Masuk' : 'Pulang'}
            </span>
            <span className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-emerald-600/95 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-white">
              <ScanFace size={11} /> Wajah terverifikasi
            </span>
          </div>

          {/* catatan */}
          <div className="mt-4">
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Catatan kegiatan <span className="font-normal text-slate-400">(opsional)</span>
            </label>
            <textarea
              value={catatan}
              onChange={(e) => setCatatan(e.target.value.slice(0, 255))}
              rows={2}
              placeholder={isIn ? 'mis. Daily standup tim produk' : 'mis. Selesai menyelesaikan laporan harian'}
              className="w-full resize-none rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 shadow-sm transition focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-200"
            />
            <p className="mt-1 text-right text-[10px] text-slate-400">{catatan.length}/255</p>
          </div>

          <p className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-500">
            Tanggal & waktu {judul.toLowerCase()} dicatat otomatis oleh server saat Anda menekan tombol kirim.
          </p>
        </div>
      )}
    </Modal>
  );
}
