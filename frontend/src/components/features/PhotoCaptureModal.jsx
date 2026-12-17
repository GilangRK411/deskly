import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, Upload, LogIn, LogOut, ImageUp } from 'lucide-react';
import Modal from '../ui/Modal.jsx';
import Button from '../ui/Button.jsx';
import Spinner from '../ui/Spinner.jsx';
import { useToast } from '../../context/ToastContext.jsx';

/**
 * PhotoCaptureModal - komponen absen dengan foto bukti:
 * 1. Kamera aktif otomatis (getUserMedia) -> ambil foto / ulangi
 * 2. Fallback upload file bila kamera tidak tersedia/ditolak
 * 3. Preview foto + catatan kegiatan -> kirim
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
  }, [stopKamera]);

  useEffect(() => {
    if (!open) reset();
  }, [open, reset]);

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

  // berhenti kamera ketika pindah ke preview
  useEffect(() => {
    if (fase === 'preview') stopKamera();
  }, [fase, stopKamera]);

  /** Ambil frame dari video -> File JPEG */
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
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        setFoto({ file: new File([blob], `absen-${mode}.jpg`, { type: 'image/jpeg' }), url: canvas.toDataURL('image/jpeg', 0.9) });
        setFase('preview');
      },
      'image/jpeg',
      0.92,
    );
  };

  /** Pilih file dari galeri */
  const pilihFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Format foto harus JPG, PNG, atau WEBP');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Ukuran foto maksimal 5 MB');
      return;
    }
    setFoto({ file, url: URL.createObjectURL(file) });
    setFase('preview');
    e.target.value = '';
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
          {/* area kamera */}
          <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-slate-900">
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className="h-full w-full scale-x-[-1] object-cover"
            />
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
            <Button variant={isIn ? 'success' : 'danger'} size="lg" onClick={ambilFoto} icon={Camera} disabled={!!kameraError || menyalakanKamera} className="w-full sm:w-auto">
              Ambil Foto
            </Button>
            <p className="text-xs text-slate-400">
              atau{' '}
              <button onClick={() => fileInputRef.current?.click()} className="font-semibold text-brand-600 underline-offset-2 hover:underline">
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
