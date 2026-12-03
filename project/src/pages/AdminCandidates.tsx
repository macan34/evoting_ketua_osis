import { useEffect, useRef, useState } from 'react';
import { AudioLines, Image as ImageIcon, Pencil, Plus, Trash2, Upload, UsersRound } from 'lucide-react';
import { api, API_BASE } from '../lib/types';
import type { Candidate } from '../lib/types';
import ConfirmModal from '../components/ConfirmModal';

const emptyForm = {
  id: 0,
  nomor_urut: '',
  nama: '',
  wakil_nama: '',
  wakil_kelas: '',
  kelas: '',
  foto: '',
  wakil_foto: '',
  foto_pasangan: '',
  poster_url: '',
  slogan: '',
  audio_url: '',
  visi: '',
  misi: '',
};
type CandidateForm = typeof emptyForm;
type PhotoField = 'foto' | 'wakil_foto' | 'foto_pasangan' | 'poster_url';

const photoFields: { field: PhotoField; label: string }[] = [
  { field: 'poster_url', label: 'Poster paslon / cover' },
  { field: 'foto', label: 'Foto ketua' },
  { field: 'wakil_foto', label: 'Foto wakil' },
  { field: 'foto_pasangan', label: 'Foto bersama' },
];

const emptyPhotoFiles: Record<PhotoField, File | null> = {
  foto: null,
  wakil_foto: null,
  foto_pasangan: null,
  poster_url: null,
};

const emptyPhotoPreviews: Record<PhotoField, string | null> = {
  foto: null,
  wakil_foto: null,
  foto_pasangan: null,
  poster_url: null,
};

async function uploadAudio(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('audio', file);
  const response = await fetch(`${API_BASE}/index.php?endpoint=candidate-audio`, {
    method: 'POST',
    body: formData,
  });
  const data = await response.json().catch(() => ({ success: false, message: 'Respons server tidak valid.' }));
  if (!response.ok || data.success === false) {
    throw new Error(data.message || `Unggah audio gagal (${response.status}).`);
  }
  return data.audio_url as string;
}

async function uploadPhoto(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('image', file);
  const response = await fetch(`${API_BASE}/index.php?endpoint=candidate-photo`, {
    method: 'POST',
    body: formData,
  });
  const data = await response.json().catch(() => ({ success: false, message: 'Respons server tidak valid.' }));
  if (!response.ok || data.success === false) {
    throw new Error(data.message || `Unggah foto gagal (${response.status}).`);
  }
  return data.image_url as string;
}

export default function AdminCandidates() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [form, setForm] = useState<CandidateForm>(emptyForm);
  const [photoFiles, setPhotoFiles] = useState(emptyPhotoFiles);
  const [photoPreviews, setPhotoPreviews] = useState(emptyPhotoPreviews);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Candidate | null>(null);
  const photoPreviewUrls = useRef(emptyPhotoPreviews);

  const load = () =>
    api<{ candidates: Candidate[] }>('/index.php?endpoint=candidates')
      .then((data) => setCandidates(data.candidates))
      .catch((err) => setError(err instanceof Error ? err.message : 'Gagal memuat kandidat.'));

  useEffect(() => {
    load();
    return () => {
      Object.values(photoPreviewUrls.current).forEach((url) => {
        if (url) URL.revokeObjectURL(url);
      });
    };
  }, []);

  const setPhotoFile = (field: PhotoField, file: File | null) => {
    const previousUrl = photoPreviewUrls.current[field];
    if (previousUrl) URL.revokeObjectURL(previousUrl);
    const previewUrl = file ? URL.createObjectURL(file) : null;
    photoPreviewUrls.current = { ...photoPreviewUrls.current, [field]: previewUrl };
    setPhotoFiles((current) => ({ ...current, [field]: file }));
    setPhotoPreviews((current) => ({ ...current, [field]: previewUrl }));
  };

  const clearPhotoFiles = () => {
    Object.values(photoPreviewUrls.current).forEach((url) => {
      if (url) URL.revokeObjectURL(url);
    });
    photoPreviewUrls.current = { ...emptyPhotoPreviews };
    setPhotoFiles({ ...emptyPhotoFiles });
    setPhotoPreviews({ ...emptyPhotoPreviews });
  };

  const openNew = () => {
    setForm(emptyForm);
    clearPhotoFiles();
    setAudioFile(null);
    setEditing(false);
    setError(null);
    setOpen(true);
  };

  const editCandidate = (candidate: Candidate) => {
    setForm({
      ...emptyForm,
      id: candidate.id,
      nomor_urut: String(candidate.nomor_urut),
      nama: candidate.nama,
      wakil_nama: candidate.wakil_nama || '',
      wakil_kelas: candidate.wakil_kelas || '',
      kelas: candidate.kelas,
      foto: candidate.foto || '',
      wakil_foto: candidate.wakil_foto || '',
      foto_pasangan: candidate.foto_pasangan || '',
      poster_url: candidate.poster_url || '',
      slogan: candidate.slogan || '',
      audio_url: candidate.audio_url || '',
      visi: candidate.visi,
      misi: candidate.misi,
    });
    clearPhotoFiles();
    setAudioFile(null);
    setEditing(true);
    setError(null);
    setOpen(true);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const [posterUrl, foto, wakilFoto, fotoPasangan, audioUrl] = await Promise.all([
        photoFiles.poster_url ? uploadPhoto(photoFiles.poster_url) : Promise.resolve(form.poster_url),
        photoFiles.foto ? uploadPhoto(photoFiles.foto) : Promise.resolve(form.foto),
        photoFiles.wakil_foto ? uploadPhoto(photoFiles.wakil_foto) : Promise.resolve(form.wakil_foto),
        photoFiles.foto_pasangan ? uploadPhoto(photoFiles.foto_pasangan) : Promise.resolve(form.foto_pasangan),
        audioFile ? uploadAudio(audioFile) : Promise.resolve(form.audio_url),
      ]);
      const payload = JSON.stringify({
        ...form,
        nomor_urut: Number(form.nomor_urut),
        poster_url: posterUrl,
        foto,
        wakil_foto: wakilFoto,
        foto_pasangan: fotoPasangan,
        audio_url: audioUrl,
      });
      await api('/index.php?endpoint=candidates', { method: editing ? 'PUT' : 'POST', body: payload });
      setOpen(false);
      setEditing(false);
      clearPhotoFiles();
      setAudioFile(null);
      setForm(emptyForm);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan kandidat.');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await api(`/index.php?endpoint=candidates&id=${deleteTarget.id}`, { method: 'DELETE' });
      setDeleteTarget(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus kandidat.');
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const setField = (field: keyof CandidateForm, value: string) => setForm((current) => ({ ...current, [field]: value }));

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1 text-sm font-semibold text-blue-700">DATA PEMILIHAN</p>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Pasangan Kandidat</h2>
          <p className="mt-1 text-sm text-slate-500">Kelola ketua, wakil, visi-misi, dan rekaman suara kampanye.</p>
        </div>
        <button onClick={openNew} className="action-primary flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white">
          <Plus size={17} /> Tambah pasangan
        </button>
      </div>

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {candidates.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 2xl:grid-cols-3">
          {candidates.map((candidate) => (
            <article key={candidate.id} className="panel-card overflow-hidden transition duration-200 hover:-translate-y-1 hover:shadow-lg">
              <div className="relative h-48 bg-slate-100">
                {(candidate.poster_url || candidate.foto_pasangan || candidate.foto) ? (
                  <img src={candidate.poster_url || candidate.foto_pasangan || candidate.foto || ''} alt={`Poster pasangan ${candidate.nama}`} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-slate-300"><ImageIcon size={42} /></div>
                )}
                <span className="absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-xl bg-white text-lg font-bold text-blue-700 shadow-md">
                  {candidate.nomor_urut}
                </span>
              </div>
              <div className="p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">Pasangan nomor {candidate.nomor_urut}</p>
                <h3 className="mt-1 text-lg font-bold text-slate-900">{candidate.nama}</h3>
                <p className="text-sm text-slate-500">{candidate.kelas}</p>
                {candidate.wakil_nama && (
                  <div className="mt-3 flex items-start gap-2 rounded-xl bg-blue-50 p-3 text-sm">
                    <UsersRound size={16} className="mt-0.5 shrink-0 text-blue-700" />
                    <div><p className="font-semibold text-blue-900">Wakil: {candidate.wakil_nama}</p><p className="text-xs text-blue-700">{candidate.wakil_kelas}</p></div>
                  </div>
                )}
                {candidate.slogan && <p className="mt-3 text-sm italic text-slate-600">“{candidate.slogan}”</p>}
                <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-500">{candidate.visi}</p>
                {candidate.audio_url && (
                  <div className="mt-4 rounded-xl bg-slate-50 p-3">
                    <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-600"><AudioLines size={15} /> Suara kampanye</p>
                    <audio controls preload="none" src={candidate.audio_url} className="w-full" aria-label={`Suara kampanye ${candidate.nama}`} />
                  </div>
                )}
                <div className="mt-5 flex gap-2 border-t border-slate-100 pt-4">
                  <button onClick={() => editCandidate(candidate)} className="action-secondary flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold">
                    <Pencil size={15} /> Ubah
                  </button>
                  <button onClick={() => setDeleteTarget(candidate)} className="action-danger flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold">
                    <Trash2 size={15} /> Hapus
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="panel-card px-6 py-14 text-center">
          <UsersRound size={34} className="mx-auto text-slate-300" />
          <h3 className="mt-3 font-semibold text-slate-800">Belum ada pasangan kandidat</h3>
          <p className="mt-1 text-sm text-slate-500">Tambahkan kandidat pertama agar siap ditampilkan di bilik suara.</p>
          <button onClick={openNew} className="action-primary mt-5 rounded-xl px-4 py-2.5 text-sm font-semibold text-white">Tambah pasangan</button>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/40 p-3 backdrop-blur-sm sm:p-6">
          <form onSubmit={submit} className="panel-card my-auto w-full max-w-2xl p-5 shadow-2xl sm:p-7">
            <div className="mb-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">Informasi kandidat</p>
              <h3 className="mt-1 text-xl font-bold text-slate-900">{editing ? 'Ubah pasangan kandidat' : 'Tambah pasangan kandidat'}</h3>
              <p className="mt-1 text-sm text-slate-500">Isi data ketua dan wakil. Data wakil dan audio bersifat opsional.</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="field-label">Nomor urut
                <input type="number" min={1} required value={form.nomor_urut} onChange={(event) => setField('nomor_urut', event.target.value)} className="field-input" />
              </label>
              <label className="field-label">Kelas ketua
                <input required value={form.kelas} placeholder="XI IPA 1" onChange={(event) => setField('kelas', event.target.value)} className="field-input" />
              </label>
              <label className="field-label">Nama ketua
                <input required value={form.nama} onChange={(event) => setField('nama', event.target.value)} className="field-input" />
              </label>
              <label className="field-label">Nama wakil ketua <span className="font-normal text-slate-400">(opsional)</span>
                <input value={form.wakil_nama} onChange={(event) => setField('wakil_nama', event.target.value)} className="field-input" />
              </label>
              <label className="field-label">Kelas wakil <span className="font-normal text-slate-400">(opsional)</span>
                <input value={form.wakil_kelas} onChange={(event) => setField('wakil_kelas', event.target.value)} className="field-input" />
              </label>
              <div className="sm:col-span-2">
                <p className="field-label">Poster dan foto pasangan <span className="font-normal text-slate-400">(opsional)</span></p>
                <p className="mt-1 text-xs text-slate-500">Pilih poster/cover paslon, foto ketua, wakil, dan foto bersama. JPG, PNG, atau WEBP, maksimal 5 MB per file.</p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {photoFields.map(({ field, label }) => {
                    const preview = photoPreviews[field] || form[field];
                    return (
                      <div key={field} className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                        <div className="mb-2 flex h-28 items-center justify-center overflow-hidden rounded-xl bg-white">
                          {preview
                            ? <img src={preview} alt={`Pratinjau ${label.toLowerCase()}`} className="h-full w-full object-cover" />
                            : <ImageIcon size={28} className="text-slate-300" />}
                        </div>
                        <p className="mb-2 text-xs font-semibold text-slate-700">{label}</p>
                        <label htmlFor={`candidate-${field}`} className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-white px-2 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-50">
                          <Upload size={13} />
                          <span className="max-w-[9rem] truncate">{photoFiles[field]?.name || 'Pilih foto'}</span>
                          <input
                            id={`candidate-${field}`}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="sr-only"
                            onChange={(event) => setPhotoFile(field, event.target.files?.[0] || null)}
                          />
                        </label>
                        {preview && (
                          <button
                            type="button"
                            onClick={() => { setField(field, ''); setPhotoFile(field, null); }}
                            className="mt-2 w-full text-xs font-medium text-red-700 hover:text-red-800"
                          >
                            Hapus foto
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
              <label className="field-label sm:col-span-2">Slogan pasangan <span className="font-normal text-slate-400">(opsional)</span>
                <input maxLength={255} value={form.slogan} placeholder="Slogan singkat pasangan kandidat" onChange={(event) => setField('slogan', event.target.value)} className="field-input" />
              </label>
              <label className="field-label sm:col-span-2">Visi
                <textarea required rows={2} value={form.visi} onChange={(event) => setField('visi', event.target.value)} className="field-input resize-y" />
              </label>
              <label className="field-label sm:col-span-2">Misi
                <textarea required rows={3} value={form.misi} onChange={(event) => setField('misi', event.target.value)} className="field-input resize-y" />
              </label>
              <div className="sm:col-span-2">
                <label className="field-label" htmlFor="candidate-audio">Audio slogan / pidato <span className="font-normal text-slate-400">(opsional, maks. 8 MB)</span></label>
                <label htmlFor="candidate-audio" className="mt-1 flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-center transition hover:border-blue-300 hover:bg-blue-50/50">
                  <Upload size={22} className="text-blue-600" />
                  <span className="mt-2 text-sm font-semibold text-slate-800">{audioFile ? audioFile.name : 'Pilih file audio untuk diunggah'}</span>
                  <span className="mt-1 text-xs text-slate-500">MP3, WAV, OGG, WEBM, M4A, atau AAC</span>
                  <input id="candidate-audio" type="file" accept="audio/*,.mp3,.wav,.ogg,.webm,.m4a,.aac" className="sr-only" onChange={(event) => setAudioFile(event.target.files?.[0] || null)} />
                </label>
                {form.audio_url && !audioFile && (
                  <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-blue-50 p-3">
                    <AudioLines size={18} className="text-blue-700" />
                    <audio controls preload="none" src={form.audio_url} className="min-w-0 flex-1" aria-label="Pratinjau suara kampanye yang tersimpan" />
                    <button type="button" onClick={() => setField('audio_url', '')} className="text-xs font-semibold text-red-700 hover:text-red-800">Hapus audio</button>
                  </div>
                )}
                {audioFile && <p className="mt-2 text-xs text-slate-500">File akan diunggah saat tombol Simpan ditekan.</p>}
              </div>
            </div>

            {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <div className="mt-6 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
              <button type="button" disabled={busy} onClick={() => setOpen(false)} className="action-secondary rounded-xl px-4 py-2.5 text-sm font-semibold">Batal</button>
              <button type="submit" disabled={busy} className="action-primary rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-wait disabled:opacity-60">
                {busy ? 'Menyimpan data...' : 'Simpan pasangan'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={!!deleteTarget}
        title="Hapus pasangan kandidat?"
        danger
        busy={busy}
        confirmLabel="Ya, hapus"
        description={<>Pasangan <strong className="text-slate-800">{deleteTarget?.nama}</strong> akan dihapus permanen. Pasangan yang sudah memiliki suara tidak dapat dihapus.</>}
        onConfirm={remove}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
