import { useEffect, useState, type ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmModal({
  open, title, description, confirmLabel = 'Konfirmasi', cancelLabel = 'Batal',
  danger = false, busy = false, onConfirm, onCancel,
}: ConfirmModalProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (open) requestAnimationFrame(() => setVisible(true));
    else setVisible(false);
  }, [open]);

  if (!open) return null;

  const accent = danger
    ? { ring: 'ring-red-500/30', icon: 'bg-red-500/15 text-red-400', btn: 'bg-red-600 hover:bg-red-500' }
    : { ring: 'ring-emerald-500/30', icon: 'bg-emerald-500/15 text-emerald-400', btn: 'bg-emerald-600 hover:bg-emerald-500' };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-opacity duration-200 ${visible ? 'opacity-100' : 'opacity-0'}`}
    >
      <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={busy ? undefined : onCancel} />
      <div
        className={`relative w-full max-w-md rounded-2xl border border-slate-700 bg-slate-800 p-6 shadow-2xl ring-4 ${accent.ring} transition-all duration-200 ${visible ? 'scale-100' : 'scale-95'}`}
      >
        <button
          onClick={onCancel}
          disabled={busy}
          className="absolute right-4 top-4 rounded-lg p-1 text-slate-400 transition hover:bg-slate-700 hover:text-slate-200"
        >
          <X size={18} />
        </button>
        <div className={`mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl ${accent.icon}`}>
          {danger ? <AlertTriangle size={24} /> : <CheckCircle2 size={24} />}
        </div>
        <h3 className="mb-2 text-xl font-semibold text-slate-100">{title}</h3>
        <div className="mb-6 text-sm leading-relaxed text-slate-400">{description}</div>
        <div className="flex justify-end gap-3">
          <button
            onClick={onCancel}
            disabled={busy}
            className="rounded-lg border border-slate-600 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-700 disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            disabled={busy}
            className={`rounded-lg px-4 py-2 text-sm font-semibold text-white transition disabled:cursor-wait disabled:opacity-60 ${accent.btn}`}
          >
            {busy ? 'Memproses...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
