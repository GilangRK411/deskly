import { TriangleAlert } from 'lucide-react';
import Modal from './Modal.jsx';
import Button from './Button.jsx';

/**
 * ConfirmModal - modal konfirmasi aksi berbahaya (mis. hapus data).
 */
export default function ConfirmModal({ open, onClose, onConfirm, loading, title = 'Konfirmasi', message, confirmLabel = 'Ya, Lanjutkan', danger = true }) {
  return (
    <Modal
      open={open}
      onClose={loading ? () => {} : onClose}
      title={title}
      size="sm"
      footer={
        <div className="flex justify-end gap-2.5">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Batal
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </div>
      }
    >
      <div className="flex items-start gap-3.5">
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${danger ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-600'}`}>
          <TriangleAlert size={22} />
        </div>
        <p className="pt-1 text-sm leading-relaxed text-slate-600">{message}</p>
      </div>
    </Modal>
  );
}
