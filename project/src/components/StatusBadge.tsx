import { CheckCircle2, XCircle } from 'lucide-react';

export default function StatusBadge({ voted }: { voted: boolean }) {
  return voted ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-400 ring-1 ring-emerald-500/30">
      <CheckCircle2 size={13} /> Sudah Memilih
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-400 ring-1 ring-amber-500/30">
      <XCircle size={13} /> Belum Memilih
    </span>
  );
}
