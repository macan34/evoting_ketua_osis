import { useEffect, useState } from 'react';
import { Clock3, Eye, Lock, LockOpen, Save, Settings2 } from 'lucide-react';
import { api } from '../lib/types';
import type { ElectionStatus, ResultPublicationMode } from '../lib/types';
import ConfirmModal from '../components/ConfirmModal';

export default function AdminSettings() {
  const [status, setStatus] = useState<ElectionStatus | null>(null);
  const [publicationMode, setPublicationMode] = useState<ResultPublicationMode | null>(null);
  const [savedPublicationMode, setSavedPublicationMode] = useState<ResultPublicationMode | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmTo, setConfirmTo] = useState<ElectionStatus | null>(null);

  useEffect(() => {
    api<{ settings: { status_pemilihan: ElectionStatus; hasil_publikasi: ResultPublicationMode } }>('/index.php?endpoint=settings')
      .then((d) => {
        setStatus(d.settings.status_pemilihan);
        setPublicationMode(d.settings.hasil_publikasi);
        setSavedPublicationMode(d.settings.hasil_publikasi);
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Gagal memuat pengaturan.'));
  }, []);

  const change = async (next: ElectionStatus) => {
    setBusy(true);
    setError(null);
    try {
      await api('/index.php?endpoint=settings', {
        method: 'PUT',
        body: JSON.stringify({ status_pemilihan: next }),
      });
      setStatus(next);
      setConfirmTo(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah status.');
      setConfirmTo(null);
    } finally {
      setBusy(false);
    }
  };

  const savePublicationMode = async () => {
    if (!publicationMode || publicationMode === savedPublicationMode) return;
    setBusy(true);
    setError(null);
    try {
      await api('/index.php?endpoint=settings', {
        method: 'PUT',
        body: JSON.stringify({ hasil_publikasi: publicationMode }),
      });
      setSavedPublicationMode(publicationMode);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan publikasi.');
    } finally {
      setBusy(false);
    }
  };

  const isOpen = status === 'dibuka';
  const publicationChanged = publicationMode !== null && publicationMode !== savedPublicationMode;

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold tracking-tight text-slate-100">Pengaturan Pemilihan</h2>

      {error && <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">{error}</p>}

      <div className="mx-auto max-w-xl rounded-2xl border border-slate-700 bg-slate-800/80 p-8 text-center">
        <div className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl ${isOpen ? 'bg-emerald-500/15' : 'bg-red-500/15'}`}>
          {isOpen ? <LockOpen size={30} className="text-emerald-400" /> : <Lock size={30} className="text-red-400" />}
        </div>
        <p className="mb-1 flex items-center justify-center gap-2 text-sm text-slate-400">
          <Settings2 size={15} /> Status pemilihan saat ini
        </p>
        <p className={`text-3xl font-bold tracking-tight ${isOpen ? 'text-emerald-400' : 'text-red-400'}`}>
          {isOpen ? 'DIBUKA' : 'DITUTUP'}
        </p>
        <p className="mt-2 text-sm text-slate-400">
          {isOpen
            ? 'Pemilih dengan token/RFID valid dapat memberikan suara sekarang.'
            : 'Pemilih tidak dapat memberikan suara. Buka pemilihan agar bilik suara aktif.'}
        </p>

        <div className="mt-6 flex justify-center gap-3">
          <button
            onClick={() => setConfirmTo('dibuka')}
            disabled={busy || isOpen}
            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <LockOpen size={16} /> Buka Pemilihan
          </button>
          <button
            onClick={() => setConfirmTo('ditutup')}
            disabled={busy || !isOpen}
            className="flex items-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Lock size={16} /> Tutup Pemilihan
          </button>
        </div>
      </div>

      <section className="mx-auto max-w-3xl rounded-2xl border border-slate-700 bg-slate-800/80 p-6 sm:p-8">
        <div className="mb-5">
          <h3 className="text-lg font-bold text-slate-100">Publikasi hasil pemilihan</h3>
          <p className="mt-1 text-sm leading-relaxed text-slate-400">
            Atur kapan pemilih dapat melihat pasangan dengan suara tertinggi setelah login.
          </p>
        </div>

        {publicationMode ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              {([
                {
                  mode: 'langsung',
                  title: 'Tampilkan langsung',
                  description: 'Pemilih dapat melihat perolehan sementara saat pemilihan berlangsung. Hasil masih dapat berubah.',
                  icon: <Eye size={18} />,
                },
                {
                  mode: 'setelah_ditutup',
                  title: 'Setelah pemilihan ditutup',
                  description: 'Hasil baru terlihat oleh pemilih setelah admin menutup pemilihan.',
                  icon: <Clock3 size={18} />,
                },
              ] as const).map((option) => {
                const active = publicationMode === option.mode;
                return (
                  <button
                    key={option.mode}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPublicationMode(option.mode)}
                    className={`rounded-xl border p-4 text-left transition ${
                      active
                        ? 'border-blue-500 bg-blue-500/10 ring-1 ring-blue-500/30'
                        : 'border-slate-700 bg-slate-900/40 hover:border-slate-500'
                    }`}
                  >
                    <span className={`flex items-center gap-2 font-semibold ${active ? 'text-blue-300' : 'text-slate-200'}`}>
                      {option.icon} {option.title}
                    </span>
                    <span className="mt-2 block text-sm leading-relaxed text-slate-400">{option.description}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                Mode “setelah ditutup” akan memublikasikan hasil secara otomatis saat pemilihan ditutup.
              </p>
              <button
                type="button"
                onClick={savePublicationMode}
                disabled={!publicationChanged || busy}
                className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Save size={16} /> {busy ? 'Menyimpan...' : 'Simpan publikasi'}
              </button>
            </div>
          </>
        ) : (
          <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-300">
            Pengaturan publikasi hasil belum tersedia. Jalankan migrasi database `results_publication_migration.sql`.
          </p>
        )}
      </section>

      <ConfirmModal
        open={!!confirmTo}
        title={confirmTo === 'dibuka' ? 'Buka Pemilihan?' : 'Tutup Pemilihan?'}
        busy={busy}
        confirmLabel={confirmTo === 'dibuka' ? 'Ya, Buka' : 'Ya, Tutup'}
        description={
          confirmTo === 'dibuka'
            ? 'Bilik suara akan aktif dan seluruh pemilih terdaftar dapat memberikan suara. Hasil quick count akan disembunyikan selama pemilihan dibuka.'
            : 'Pemilih tidak dapat lagi memberikan suara. Quick count dan hasil akhir akan dapat dilihat admin.'
        }
        onConfirm={() => confirmTo && change(confirmTo)}
        onCancel={() => setConfirmTo(null)}
      />
    </div>
  );
}
