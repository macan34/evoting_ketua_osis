import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Fingerprint, IdCard, KeyRound, LogIn, ScanLine, ShieldCheck, Sparkles, Vote } from 'lucide-react';
import { api } from '../lib/types';
import { useAuth } from '../lib/auth';
import type { Voter } from '../lib/types';

type Mode = 'token' | 'rfid';

export default function LoginVoter({ onDone }: { onDone: (v: Voter) => void }) {
  const { login } = useAuth();
  const [mode, setMode] = useState<Mode>('token');
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const rfidRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (mode === 'rfid' || window.matchMedia('(min-width: 768px)').matches) rfidRef.current?.focus();
  }, [mode]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return setError(mode === 'token' ? 'Token wajib diisi.' : 'UID RFID wajib diisi / tempelkan kartu.');

    setBusy(true);
    setError(null);
    try {
      const qs = mode === 'token' ? `token=${encodeURIComponent(trimmed)}` : `rfid_uid=${encodeURIComponent(trimmed)}`;
      const data = await api<{ voter: Voter }>(`/vote.php?${qs}`);
      login(data.voter);
      onDone(data.voter);
      setValue('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan.');
    } finally {
      setBusy(false);
      rfidRef.current?.focus();
    }
  };

  const tabClass = (active: boolean) =>
    `flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-all duration-200 ${
      active ? 'bg-blue-600 text-white shadow-md shadow-blue-950/40' : 'text-slate-400 hover:bg-slate-700/60 hover:text-slate-200'
    }`;

  return (
    <div className="voter-login-page min-h-screen">
      <main className="relative mx-auto grid min-h-screen max-w-6xl items-center gap-7 px-4 py-6 sm:px-6 sm:py-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:py-12">
        <section className="voter-login-hero">
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold tracking-wide text-white backdrop-blur">
              <Sparkles size={14} /> PEMILIHAN OSIS DIGITAL
            </div>
            <h1 className="mt-6 max-w-xl text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
              Satu suara untuk <span className="voter-login-highlight">masa depan bersama.</span>
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-6 text-blue-50 sm:text-base sm:leading-7">
              Kenali pasangan calon, pahami visi-misinya, lalu tentukan pilihanmu dengan aman dan nyaman.
            </p>

            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                <ShieldCheck size={19} className="text-emerald-200" />
                <p className="mt-3 text-sm font-bold text-white">Pilihan tetap rahasia</p>
                <p className="mt-1 text-xs leading-relaxed text-blue-100">Suaramu tercatat aman dan hanya dapat digunakan satu kali.</p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                <Fingerprint size={19} className="text-cyan-200" />
                <p className="mt-3 text-sm font-bold text-white">Masuk dengan mudah</p>
                <p className="mt-1 text-xs leading-relaxed text-blue-100">Gunakan token pemilih atau kartu RFID yang sudah terdaftar.</p>
              </div>
            </div>

            <div className="voter-preview-card mt-7 hidden max-w-md sm:block">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-blue-100">Langkah memilih</p>
                  <p className="mt-1 text-sm font-bold text-white">Kenali. Pilih. Konfirmasi.</p>
                </div>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-white"><Vote size={20} /></span>
              </div>
              <div className="mt-4 flex items-center gap-2">
                {['Lihat paslon', 'Pilih satu', 'Kirim suara'].map((step, index) => (
                  <div key={step} className="flex min-w-0 flex-1 items-center gap-2">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-[11px] font-bold text-blue-700">{index + 1}</span>
                    <span className="truncate text-[11px] font-medium text-blue-50">{step}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="panel-card w-full p-5 shadow-xl shadow-slate-200/60 sm:p-8">
          <div className="mb-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
              <Vote size={24} />
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Selamat datang, pemilih!</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-500">Masuk untuk mengikuti pemilihan. Jika pemilihan sudah ditutup, hasilnya akan ditampilkan.</p>
          </div>

          <div className="mb-5 flex gap-2 rounded-2xl bg-slate-100 p-1.5">
            <button type="button" className={tabClass(mode === 'token')} onClick={() => { setMode('token'); setError(null); }}>
              <KeyRound size={16} /> Login Token
            </button>
            <button type="button" className={tabClass(mode === 'rfid')} onClick={() => { setMode('rfid'); setError(null); }}>
              <IdCard size={16} /> Login RFID
            </button>
          </div>

          <form onSubmit={submit} className="space-y-4">
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">
                {mode === 'token' ? 'Token Pemilih' : 'UID RFID'}
              </span>
              <div className="relative">
                {mode === 'rfid' && (
                  <ScanLine size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-emerald-400" />
                )}
                <input
                  ref={rfidRef}
                  type="text"
                  value={value}
                  onChange={(e) => { setValue(e.target.value); setError(null); }}
                  placeholder={mode === 'token' ? 'Contoh: EVT-4F2A81K9' : 'Contoh: 04:A2:1B:3C'}
                  className={`w-full rounded-xl border border-slate-200 bg-white py-3 text-slate-900 placeholder-slate-400 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 ${mode === 'rfid' ? 'pl-10 pr-3' : 'px-3.5'}`}
                />
              </div>
            </label>

            {error && (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700">{error}</p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="action-primary flex w-full items-center justify-center gap-2 rounded-xl py-3.5 font-bold text-white disabled:cursor-wait disabled:opacity-60"
            >
              <LogIn size={18} />
              {busy ? 'Memeriksa...' : 'Masuk Bilik Suara'}
            </button>
          </form>

          <div className="mt-5 flex items-start gap-3 rounded-xl bg-emerald-50 p-3.5">
            <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-700" />
            <p className="text-xs leading-relaxed text-emerald-900">Data login digunakan untuk memastikan hak pilihmu. Setiap pemilih hanya dapat memberikan satu suara.</p>
          </div>
        </section>
      </main>
    </div>
  );
}
