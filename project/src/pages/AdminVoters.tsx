import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, KeyRound, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { api } from '../lib/types';
import type { Voter } from '../lib/types';
import { createVotersWorkbook } from '../lib/voterExport';
import ConfirmModal from '../components/ConfirmModal';
import StatusBadge from '../components/StatusBadge';

const emptyForm = { id: 0, nama: '', kelas: '', token: '', rfid_uid: '' };
const TOKEN_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const PAGE_SIZE = 10;

function createRandomToken() {
  let suffix = '';
  while (suffix.length < 8) {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    for (const byte of bytes) {
      if (byte < 252) suffix += TOKEN_ALPHABET[byte % TOKEN_ALPHABET.length];
      if (suffix.length === 8) break;
    }
  }
  return `EVT-${suffix}`;
}

export default function AdminVoters() {
  const [voters, setVoters] = useState<Voter[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Voter | null>(null);

  const load = () =>
    api<{ voters: Voter[] }>('/index.php?endpoint=voters')
      .then((d) => {
        setVoters(d.voters);
        setCurrentPage((page) => Math.min(page, Math.max(1, Math.ceil(d.voters.length / PAGE_SIZE))));
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Gagal memuat pemilih.'));

  useEffect(() => { load(); }, []);

  const totalPages = Math.max(1, Math.ceil(voters.length / PAGE_SIZE));
  const pageVoters = voters.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const firstItem = voters.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const lastItem = Math.min(currentPage * PAGE_SIZE, voters.length);

  const exportVoters = () => {
    if (voters.length === 0) return;
    setExporting(true);
    setError(null);
    try {
      const workbook = createVotersWorkbook(voters);
      const blob = new Blob([workbook.buffer as ArrayBuffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `data-pemilih-${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengekspor data pemilih.');
    } finally {
      setExporting(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api('/index.php?endpoint=voters', {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify({ ...form, rfid_uid: form.rfid_uid || null }),
      });
      setOpen(false);
      setEditing(false);
      setForm(emptyForm);
      if (!editing) setCurrentPage(1);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan pemilih.');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await api(`/index.php?endpoint=voters&id=${deleteTarget.id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus pemilih.');
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold tracking-tight text-slate-100">Data Pemilih, Token & RFID</h2>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={exportVoters}
            disabled={voters.length === 0 || exporting}
            className="flex items-center gap-2 rounded-lg border border-slate-600 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download size={16} /> {exporting ? 'Mengekspor...' : 'Ekspor Excel'}
          </button>
          <button
            onClick={() => { setForm({ ...emptyForm, token: createRandomToken() }); setEditing(false); setError(null); setOpen(true); }}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500"
          >
            <Plus size={16} /> Tambah Pemilih
          </button>
        </div>
      </div>

      <p className="text-sm text-amber-300">
        File ekspor berisi token dan UID RFID. Bagikan hanya kepada pihak yang berwenang.
      </p>

      {error && <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">{error}</p>}

      <div className="overflow-x-auto rounded-xl border border-slate-700 bg-slate-800/80">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-700 text-xs uppercase tracking-wider text-slate-400">
              <th className="px-4 py-3">Nama</th>
              <th className="px-4 py-3">Kelas</th>
              <th className="px-4 py-3">Token</th>
              <th className="px-4 py-3">UID RFID</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {pageVoters.map((v) => (
              <tr key={v.id} className="border-b border-slate-700/60 transition hover:bg-slate-700/30">
                <td className="px-4 py-3 font-medium text-slate-100">{v.nama}</td>
                <td className="px-4 py-3 text-slate-300">{v.kelas}</td>
                <td className="px-4 py-3">
                  <code className="rounded bg-slate-900 px-2 py-1 text-xs text-emerald-400 ring-1 ring-slate-700">{v.token}</code>
                </td>
                <td className="px-4 py-3">
                  {v.rfid_uid
                    ? <code className="rounded bg-slate-900 px-2 py-1 text-xs text-blue-400 ring-1 ring-slate-700">{v.rfid_uid}</code>
                    : <span className="text-xs italic text-slate-500">tidak ada</span>}
                </td>
                <td className="px-4 py-3"><StatusBadge voted={v.status_memilih === 1} /></td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => {
                        setForm({ id: v.id, nama: v.nama, kelas: v.kelas, token: v.token, rfid_uid: v.rfid_uid || '' });
                        setEditing(true);
                        setOpen(true);
                      }}
                      className="rounded-lg border border-slate-600 p-2 text-slate-300 transition hover:bg-slate-700"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(v)}
                      className="rounded-lg border border-red-500/40 p-2 text-red-400 transition hover:bg-red-500/10"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {voters.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">Belum ada data pemilih.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-400">
        <span>Menampilkan {firstItem}-{lastItem} dari {voters.length} pemilih</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
            disabled={currentPage === 1}
            aria-label="Halaman sebelumnya"
            className="rounded-lg border border-slate-600 p-2 text-slate-300 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft size={16} />
          </button>
          <span>Halaman {currentPage} dari {totalPages}</span>
          <button
            type="button"
            onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
            disabled={currentPage === totalPages}
            aria-label="Halaman berikutnya"
            className="rounded-lg border border-slate-600 p-2 text-slate-300 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/80 p-4 backdrop-blur-sm">
          <form onSubmit={submit} className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-800 p-6 shadow-2xl">
            <h3 className="mb-5 text-lg font-bold text-slate-100">{editing ? 'Ubah Pemilih' : 'Tambah Pemilih'}</h3>
            <div className="space-y-4">
              <label className="block">
                <span className="mb-1 block text-sm text-slate-300">Nama Siswa</span>
                <input type="text" required value={form.nama}
                  onChange={(e) => setForm({ ...form, nama: e.target.value })}
                  className="w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-slate-100 outline-none focus:border-blue-500" />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm text-slate-300">Kelas</span>
                <input type="text" required value={form.kelas} placeholder="X IPA 1"
                  onChange={(e) => setForm({ ...form, kelas: e.target.value })}
                  className="w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-slate-100 outline-none focus:border-blue-500" />
              </label>
              <label className="block">
                <span className="mb-1 flex items-center gap-1.5 text-sm text-slate-300">
                  <KeyRound size={14} className="text-emerald-400" /> Token pemilih
                </span>
                <input type="text" required value={form.token} placeholder="EVT-XXXXXXXX"
                  onChange={(e) => setForm({ ...form, token: e.target.value })}
                  className="w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-slate-100 outline-none focus:border-blue-500" />
                {!editing && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, token: createRandomToken() })}
                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 transition hover:text-blue-900"
                  >
                    <RefreshCw size={13} /> Buat kode acak baru
                  </button>
                )}
              </label>
              <label className="block">
                <span className="mb-1 block text-sm text-slate-300">UID RFID (opsional)</span>
                <input type="text" value={form.rfid_uid} placeholder="04:A2:1B:3C"
                  onChange={(e) => setForm({ ...form, rfid_uid: e.target.value })}
                  className="w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-slate-100 outline-none focus:border-blue-500" />
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setOpen(false)}
                className="rounded-lg border border-slate-600 px-4 py-2 text-sm text-slate-300 transition hover:bg-slate-700">Batal</button>
              <button type="submit" disabled={busy}
                className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-60">
                {busy ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={!!deleteTarget}
        title="Hapus Pemilih?"
        danger
        busy={busy}
        confirmLabel="Ya, Hapus"
        description={<>Pemilih <strong className="text-slate-200">{deleteTarget?.nama}</strong> dan suaranya (jika ada) akan dihapus permanen.</>}
        onConfirm={remove}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
