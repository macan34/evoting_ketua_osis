import { useEffect, useState } from 'react';
import { Crown, Lock, BarChart3 } from 'lucide-react';
import { api } from '../lib/types';
import type { QuickCountResult } from '../lib/types';

export default function QuickCount() {
  const [results, setResults] = useState<QuickCountResult[]>([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ results: QuickCountResult[]; total_suara: number }>('/index.php?endpoint=quickcount')
      .then((d) => { setResults(d.results); setTotal(d.total_suara); })
      .catch((e) => setError(e instanceof Error ? e.message : 'Gagal memuat hasil.'));
  }, []);

  if (error) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-slate-700 bg-slate-800/80 p-8 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-500/15">
          <Lock size={30} className="text-red-400" />
        </div>
        <h3 className="text-lg font-bold text-slate-100">Quick Count Terkunci</h3>
        <p className="mt-2 text-sm text-slate-400">{error}</p>
        <p className="mt-1 text-xs text-slate-500">Tutup pemilihan di menu Pengaturan untuk melihat hasil akhir.</p>
      </div>
    );
  }

  const maxVotes = Math.max(...results.map((r) => r.jumlah_suara), 1);
  const winners = results.filter((r) => r.jumlah_suara === maxVotes && total > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight text-slate-100">
          <BarChart3 size={22} className="text-emerald-500" /> Quick Count — Hasil Akhir
        </h2>
        <span className="rounded-full bg-slate-800 px-3 py-1 text-sm text-slate-300 ring-1 ring-slate-700">
          Total suara: <strong className="text-emerald-400">{total}</strong>
        </span>
      </div>

      {winners.length > 0 && (
        <div className="flex flex-wrap gap-4">
          {winners.map((w) => (
            <div key={w.id} className="flex flex-1 items-center gap-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 ring-1 ring-amber-500/20 sm:min-w-[320px]">
              {w.foto && <img src={w.foto} alt={w.nama} className="h-14 w-14 rounded-xl object-cover ring-2 ring-amber-500/50" />}
              <div>
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-400">
                  <Crown size={13} /> Suara Terbanyak
                </p>
                <p className="text-lg font-bold text-slate-100">No. {w.nomor_urut} — {w.nama}</p>
                {w.wakil_nama && <p className="text-sm text-slate-300">Wakil: {w.wakil_nama}</p>}
                <p className="text-sm text-slate-400">{w.kelas} · {w.jumlah_suara} suara ({w.persentase}%)</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="space-y-4">
        {results.map((r) => (
          <div key={r.id} className="panel-card p-5">
            <div className="flex items-center gap-4">
              {r.foto ? (
                <img src={r.foto} alt={r.nama} className="h-14 w-14 rounded-xl object-cover ring-1 ring-slate-600" />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-slate-700 text-lg font-bold text-slate-400">
                  {r.nomor_urut}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-bold text-slate-100">No. {r.nomor_urut} — {r.nama}</h3>
                  <p className="text-sm text-slate-300">
                    <strong className="text-emerald-400">{r.jumlah_suara}</strong> suara
                    <span className="ml-2 text-slate-500">({r.persentase}%)</span>
                  </p>
                </div>
                <p className="text-xs text-emerald-400">{r.kelas}</p>
                {r.wakil_nama && <p className="mt-1 text-xs text-slate-500">Wakil: {r.wakil_nama}{r.wakil_kelas ? ` · ${r.wakil_kelas}` : ''}</p>}
                {r.slogan && <p className="mt-2 text-sm italic text-slate-600">“{r.slogan}”</p>}
                <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-700">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${r.jumlah_suara === maxVotes && total > 0 ? 'bg-gradient-to-r from-amber-500 to-amber-400' : 'bg-gradient-to-r from-blue-600 to-emerald-500'}`}
                    style={{ width: `${r.persentase}%` }}
                  />
                </div>
                <div className="mt-2 flex justify-between text-[11px] text-slate-500">
                  <span>0</span><span>{maxVotes} suara (maks)</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
