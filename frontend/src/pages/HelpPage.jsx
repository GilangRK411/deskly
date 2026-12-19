import { useCallback, useEffect, useState } from 'react';
import { BookOpenText, Download, ExternalLink, FileText, FileWarning, RefreshCw } from 'lucide-react';
import DashboardLayout from '../components/layout/DashboardLayout.jsx';
import Card from '../components/ui/Card.jsx';
import Button from '../components/ui/Button.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import Spinner from '../components/ui/Spinner.jsx';

// File panduan disajikan sebagai file statis oleh API Gateway.
// Sumber file: frontend/public/manual.pdf (tersalin otomatis ke dist saat build).
const PDF_URL = '/manual.pdf';

/**
 * HelpPage (/bantuan) - menampilkan PDF panduan penggunaan aplikasi.
 * - Pembaca PDF tertanam (viewer bawaan browser) + tombol unduh & buka di tab baru
 * - Jika manual.pdf belum ada, tampilkan panduan penempatan file (bukan error)
 */
export default function HelpPage() {
  const [status, setStatus] = useState('memuat'); // 'memuat' | 'tersedia' | 'tidak-ada'

  const periksaFile = useCallback(() => {
    setStatus('memuat');
    // cache: 'no-store' -> selalu cek ulang ke server (bukan cache browser),
    // agar status ketersediaan manual.pdf selalu mutakhir.
    fetch(PDF_URL, { method: 'HEAD', cache: 'no-store' })
      .then((res) => setStatus(res.ok ? 'tersedia' : 'tidak-ada'))
      .catch(() => setStatus('tidak-ada'));
  }, []);

  useEffect(() => {
    periksaFile();
  }, [periksaFile]);

  const unduh = () => {
    const a = document.createElement('a');
    a.href = PDF_URL;
    a.download = 'manual.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <DashboardLayout title="Bantuan" subtitle="Panduan penggunaan aplikasi Deskly">
      {status === 'tersedia' ? (
        <Card className="overflow-hidden">
          {/* header panduan */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-600/10 text-brand-600">
                <BookOpenText size={22} />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-bold text-slate-900">Panduan Penggunaan Aplikasi</h3>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
                  <FileText size={12} className="shrink-0" /> manual.pdf &mdash; dokumen PDF
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" icon={Download} onClick={unduh}>
                Unduh
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={ExternalLink}
                onClick={() => window.open(PDF_URL, '_blank', 'noopener,noreferrer')}
              >
                Buka di Tab Baru
              </Button>
            </div>
          </div>

          {/* pembaca PDF tertanam */}
          <iframe
            src={PDF_URL}
            title="Panduan Penggunaan Aplikasi Deskly"
            className="h-[74vh] w-full bg-slate-50"
          />
        </Card>
      ) : status === 'tidak-ada' ? (
        <Card>
          <EmptyState
            icon={FileWarning}
            title="Panduan belum tersedia"
            description="File manual.pdf belum ditemukan. Letakkan manual.pdf di folder frontend/public lalu jalankan build ulang frontend (npm run build), atau salin langsung ke frontend/dist/manual.pdf."
            action={
              <Button variant="secondary" size="sm" icon={RefreshCw} onClick={periksaFile}>
                Periksa Ulang
              </Button>
            }
          />
        </Card>
      ) : (
        <Card className="flex h-[50vh] items-center justify-center">
          <Spinner size={32} />
        </Card>
      )}

      <p className="mt-4 text-center text-xs text-slate-400">
        Masih butuh bantuan lain? Hubungi tim IT PT XYZ Indonesia.
      </p>
    </DashboardLayout>
  );
}
