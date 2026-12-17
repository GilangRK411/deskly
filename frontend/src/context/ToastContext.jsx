import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { CheckCircle2, XCircle, Info } from 'lucide-react';

/**
 * ToastContext - sistem notifikasi ringan (success / error / info).
 * Dipasang di App, dipakai lewat useToast().show({type, message}).
 */
const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const remove = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const show = useCallback(
    ({ type = 'info', message, duration = 4000 }) => {
      const id = ++idRef.current;
      setToasts((list) => [...list, { id, type, message }]);
      if (duration > 0) {
        setTimeout(() => remove(id), duration);
      }
    },
    [remove],
  );

  const value = { show, success: (m) => show({ type: 'success', message: m }), error: (m) => show({ type: 'error', message: m }) };

  return (
    <ToastContext.Provider value={value}>
      {children}
      {/* wadah toast - kanan atas */}
      <div className="pointer-events-none fixed right-4 top-4 z-[100] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border p-3.5 shadow-lg backdrop-blur animate-slide-in-right ${
              t.type === 'success'
                ? 'border-emerald-200 bg-emerald-50/95 text-emerald-800'
                : t.type === 'error'
                  ? 'border-rose-200 bg-rose-50/95 text-rose-800'
                  : 'border-sky-200 bg-sky-50/95 text-sky-800'
            }`}
            role="status"
          >
            {t.type === 'success' ? (
              <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
            ) : t.type === 'error' ? (
              <XCircle size={19} className="mt-0.5 shrink-0" />
            ) : (
              <Info size={19} className="mt-0.5 shrink-0" />
            )}
            <p className="flex-1 text-sm font-medium leading-relaxed">{t.message}</p>
            <button
              onClick={() => remove(t.id)}
              className="shrink-0 rounded-md p-0.5 opacity-60 transition hover:opacity-100"
              aria-label="Tutup notifikasi"
            >
              <XCircle size={15} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast harus dipakai di dalam <ToastProvider>');
  return ctx;
}
