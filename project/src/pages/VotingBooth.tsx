import { useEffect, useRef, useState } from 'react';
import { BadgeCheck, CheckCircle2, Crown, Eye, Image as ImageIcon, LogOut, Sparkles, Vote, X } from 'lucide-react';
import { api, type Candidate, type PublishedElectionResults, type Voter } from '../lib/types';
import { useAuth } from '../lib/auth';
import ConfirmModal from '../components/ConfirmModal';

export default function VotingBooth({ voter, onVoted }: { voter: Voter; onVoted: () => void }) {
  const { logout } = useAuth();
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [publishedResults, setPublishedResults] = useState<PublishedElectionResults | null>(null);
  const [resultsLoaded, setResultsLoaded] = useState(false);
  const [resultsLoading, setResultsLoading] = useState(true);
  const [resultsRetry, setResultsRetry] = useState(0);
  const [selected, setSelected] = useState<Candidate | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultsError, setResultsError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [detailCandidate, setDetailCandidate] = useState<Candidate | null>(null);
  const winnerDialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    api<{ candidates: Candidate[] }>('/index.php?endpoint=candidates')
      .then((d) => setCandidates(d.candidates))
      .catch((e) => setError(e instanceof Error ? e.message : 'Gagal memuat kandidat.'));
  }, []);

  useEffect(() => {
    let active = true;
    const loadPublishedResults = (initialLoad: boolean) => {
      if (initialLoad) setResultsLoading(true);
      api<PublishedElectionResults>('/index.php?endpoint=published-results')
        .then((results) => {
          if (!active) return;
          setPublishedResults(results);
          setResultsLoaded(true);
          setResultsError(null);
        })
        .catch((e) => {
          if (active) setResultsError(e instanceof Error ? e.message : 'Gagal memuat publikasi hasil.');
        })
        .finally(() => {
          if (active && initialLoad) setResultsLoading(false);
        });
    };

    loadPublishedResults(true);
    const refreshInterval = window.setInterval(() => loadPublishedResults(false), 30000);
    return () => {
      active = false;
      window.clearInterval(refreshInterval);
    };
  }, [resultsRetry]);

  useEffect(() => {
    if (!detailCandidate) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDetailCandidate(null);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [detailCandidate]);

  useEffect(() => {
    if (publishedResults?.status_pemilihan !== 'ditutup') return;
    const keepFocusInWinnerDialog = (event: KeyboardEvent) => {
      if (event.key === 'Tab' || event.key === 'Escape') {
        event.preventDefault();
        winnerDialogRef.current?.focus();
      }
    };
    winnerDialogRef.current?.focus();
    window.addEventListener('keydown', keepFocusInWinnerDialog);
    return () => window.removeEventListener('keydown', keepFocusInWinnerDialog);
  }, [publishedResults?.status_pemilihan]);

  const castVote = async () => {
    if (!selected) return;
    setBusy(true);
    setError(null);
    try {
      await api('/vote.php', {
        method: 'POST',
        body: JSON.stringify({ voter_id: voter.id, candidate_id: selected.id }),
      });
      setConfirming(false);
      setDone(true);
      onVoted();
    } catch (err) {
      setConfirming(false);
      setError(err instanceof Error ? err.message : 'Gagal menyimpan suara.');
    } finally {
      setBusy(false);
    }
  };

  if (!resultsLoaded) {
    return (
      <div className="voter-success-page flex min-h-screen items-center justify-center p-4">
        <section className="panel-card w-full max-w-lg p-7 text-center" role={resultsLoading ? 'status' : 'alert'}>
          {resultsLoading ? (
            <>
              <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
              <h1 className="text-lg font-bold text-slate-900">Memeriksa status pemilihan...</h1>
              <p className="mt-2 text-sm text-slate-500">Bilik suara akan dibuka setelah status pemilihan terverifikasi.</p>
            </>
          ) : (
            <>
              <h1 className="text-lg font-bold text-slate-900">Status pemilihan belum dapat diperiksa</h1>
              <p className="mt-2 text-sm text-slate-600">{resultsError}</p>
              <button
                type="button"
                onClick={() => setResultsRetry((retry) => retry + 1)}
                className="action-primary mt-5 rounded-xl px-5 py-2.5 text-sm font-bold text-white"
              >
                Coba lagi
              </button>
            </>
          )}
        </section>
      </div>
    );
  }

  if (publishedResults?.status_pemilihan === 'ditutup') {
    return (
      <div className="fixed inset-0 z-[100] flex min-h-screen items-center justify-center overflow-y-auto bg-slate-950/80 p-4 backdrop-blur-sm">
        <section
          ref={winnerDialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="election-winner-title"
          tabIndex={-1}
          className="panel-card my-auto w-full max-w-xl overflow-hidden text-center shadow-2xl outline-none"
        >
          <div className="voter-success-banner px-6 py-8 text-white sm:px-10">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-white/25 bg-white/15">
              <Crown size={34} />
            </div>
            <p className="mt-4 text-xs font-bold uppercase tracking-[0.16em] text-emerald-50">Hasil pemilihan dipublikasikan</p>
            <h1 id="election-winner-title" className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
              {publishedResults.winners.length === 1 ? 'Pemenang Ketua OSIS' : 'Hasil Suara Seri'}
            </h1>
          </div>
          <div className="space-y-3 p-5 sm:p-7">
            {publishedResults.winners.length > 0 ? publishedResults.winners.map((winner) => {
              const winnerPoster = winner.poster_url || winner.foto_pasangan || winner.foto;
              return (
                <article key={winner.id} className="rounded-2xl border border-amber-100 bg-amber-50/70 p-4 text-center">
                  {winnerPoster ? (
                    <img src={winnerPoster} alt={`Poster pasangan calon ${winner.nomor_urut}`} className="mx-auto block aspect-[3/4] w-full max-w-[280px] rounded-2xl object-cover shadow-md ring-1 ring-amber-200" />
                  ) : (
                    <div className="mx-auto flex aspect-[3/4] w-full max-w-[280px] flex-col items-center justify-center gap-3 rounded-2xl bg-amber-100 text-amber-700">
                      <Crown size={42} />
                      <span className="text-sm font-bold">Paslon nomor</span>
                      <span className="text-4xl font-extrabold">
                      {winner.nomor_urut}
                      </span>
                    </div>
                  )}
                  <div className="mt-4 min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wide text-amber-700">Paslon nomor {winner.nomor_urut}</p>
                    <h2 className="mt-1 font-bold text-slate-900">{winner.nama}</h2>
                    {winner.wakil_nama && <p className="mt-0.5 text-sm text-slate-600">Wakil: {winner.wakil_nama}</p>}
                    <p className="mt-1 text-xs text-slate-500">{winner.kelas}</p>
                  </div>
                </article>
              );
            }) : (
              <p className="rounded-xl bg-slate-50 px-4 py-5 text-sm text-slate-600">
                Belum ada hasil pemenang yang dapat ditampilkan.
              </p>
            )}
          </div>
        </section>
      </div>
    );
  }

  if (done) {
    return (
      <div className="voter-success-page flex min-h-screen items-center justify-center p-4 sm:p-8">
        <div className="panel-card w-full max-w-xl overflow-hidden text-center">
          <div className="voter-success-banner px-6 py-10 text-white sm:px-10">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[1.75rem] border border-white/25 bg-white/15 shadow-lg backdrop-blur">
              <CheckCircle2 size={42} />
            </div>
            <p className="mt-5 text-xs font-bold uppercase tracking-[0.18em] text-emerald-50">Suara berhasil dikirim</p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">Terima kasih, {voter.nama}!</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-emerald-50">Partisipasimu berarti untuk masa depan sekolah. Pilihanmu telah tercatat secara rahasia.</p>
          </div>
          <div className="p-6 sm:p-8">
            <div className="flex items-start gap-3 rounded-2xl bg-emerald-50 p-4 text-left">
              <BadgeCheck size={20} className="mt-0.5 shrink-0 text-emerald-700" />
              <div>
                <p className="text-sm font-bold text-emerald-900">Hak pilih telah digunakan</p>
                <p className="mt-1 text-xs leading-relaxed text-emerald-800">Satu suara dari {voter.nama} sudah masuk. Kamu dapat keluar dari bilik suara dengan aman.</p>
              </div>
            </div>
            <button onClick={logout} className="action-primary mt-5 flex w-full items-center justify-center gap-2 rounded-xl py-3 font-bold text-white">
              <LogOut size={17} /> Selesai
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="voter-page-shell min-h-screen px-4 py-5 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-6xl">
        <section className="voter-booth-hero mb-7 overflow-hidden rounded-[1.75rem] p-5 text-white sm:mb-9 sm:rounded-[2rem] sm:p-8 lg:p-10">
          <div className="relative z-10 flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-bold tracking-[0.14em] text-white backdrop-blur sm:text-xs">
              <Sparkles size={14} /> PEMILIHAN KETUA OSIS
            </span>
            <button
              onClick={logout}
              className="flex shrink-0 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/20 sm:px-4 sm:text-sm"
            >
              <LogOut size={15} /> Keluar
            </button>
          </div>
          <div className="relative z-10 mt-6 grid items-end gap-6 md:grid-cols-[1fr_auto]">
            <div>
              <h1 className="max-w-2xl text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
                Saatnya pilih <span className="voter-hero-highlight">pasangan terbaik.</span>
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-blue-50 sm:text-base">
                Kenali calon, buka detail foto dan visi-misinya, lalu tentukan pilihanmu.
              </p>
            </div>
            <div className="voter-identity-card">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-lg font-bold text-white">
                {voter.nama.trim().charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-blue-100">Pemilih masuk</p>
                <p className="mt-0.5 truncate text-sm font-bold text-white">{voter.nama}</p>
                <p className="text-xs text-blue-100">{voter.kelas}</p>
              </div>
              <BadgeCheck size={19} className="ml-auto shrink-0 text-emerald-200" />
            </div>
          </div>
          <div className="relative z-10 mt-7 grid gap-2 border-t border-white/20 pt-5 sm:grid-cols-3 sm:gap-4">
            {[
              { number: '01', label: 'Kenali pasangan calon' },
              { number: '02', label: 'Baca detail & visi misi' },
              { number: '03', label: 'Pilih dan konfirmasi' },
            ].map((step) => (
              <div key={step.number} className="flex items-center gap-3 rounded-xl bg-white/10 px-3 py-2.5 backdrop-blur">
                <span className="text-xs font-extrabold text-cyan-200">{step.number}</span>
                <span className="text-xs font-semibold text-white sm:text-sm">{step.label}</span>
              </div>
            ))}
          </div>
        </section>

        {resultsError && (
          <p role="status" className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Informasi hasil pemilihan belum dapat dimuat. {resultsError}
          </p>
        )}

        {publishedResults?.published && (
          <section aria-live="polite" className="mb-7 overflow-hidden rounded-[1.75rem] border border-amber-200 bg-gradient-to-br from-amber-50 via-white to-blue-50 p-5 shadow-sm sm:p-7">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                <Crown size={24} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-amber-700">
                  {publishedResults.status_pemilihan === 'dibuka' ? 'Hasil sementara dipublikasikan' : 'Hasil pemilihan dipublikasikan'}
                </p>
                <h2 className="mt-1 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                  {publishedResults.status_pemilihan === 'dibuka'
                    ? 'Pasangan dengan suara tertinggi saat ini'
                    : publishedResults.winners.length === 1
                      ? 'Ketua OSIS terpilih'
                      : 'Perolehan suara tertinggi'}
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  {publishedResults.status_pemilihan === 'dibuka'
                    ? 'Perolehan sementara masih dapat berubah selama pemilihan berlangsung.'
                    : 'Hasil akhir pemilihan telah tersedia.'}
                </p>
              </div>
            </div>

            {publishedResults.winners.length > 0 ? (
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {publishedResults.winners.map((winner) => {
                  const winnerImage = winner.foto_pasangan || winner.poster_url || winner.foto;
                  return (
                    <article key={winner.id} className="flex items-center gap-4 rounded-2xl border border-white bg-white/90 p-4 shadow-sm">
                      {winnerImage ? (
                        <img src={winnerImage} alt={`Pasangan calon ${winner.nomor_urut}`} className="h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-amber-200" />
                      ) : (
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-xl font-extrabold text-amber-700">
                          {winner.nomor_urut}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-bold uppercase tracking-wide text-amber-700">Paslon nomor {winner.nomor_urut}</p>
                        <h3 className="mt-0.5 truncate font-bold text-slate-900">{winner.nama}</h3>
                        {winner.wakil_nama && <p className="truncate text-sm text-slate-600">Wakil: {winner.wakil_nama}</p>}
                        <p className="mt-1 text-xs text-slate-500">{winner.kelas}</p>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <p className="mt-5 rounded-xl bg-white/80 px-4 py-3 text-sm text-slate-600">Hasil sementara belum tersedia.</p>
            )}
          </section>
        )}

        {error && (
          <p role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
        )}

        {candidates.length === 0 && !error && (
          <div className="panel-card p-8 text-center text-slate-500">Belum ada pasangan kandidat yang terdaftar.</div>
        )}

        {candidates.length > 0 && (
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700">Kenali pilihanmu</p>
              <h2 className="mt-1 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">Pasangan calon</h2>
              <p className="mt-1 text-sm text-slate-500">Lihat thumbnail poster, lalu tekan detail untuk mengenal paslon.</p>
            </div>
            <span className="rounded-full border border-blue-100 bg-white px-3 py-1.5 text-xs font-bold text-blue-700 shadow-sm">
              {candidates.length} pasangan
            </span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 xl:grid-cols-4">
          {candidates.map((c) => {
            const active = selected?.id === c.id;
            const poster = c.poster_url || c.foto_pasangan || c.foto;
            return (
              <article
                key={c.id}
                className={`poster-card panel-card overflow-hidden transition-all duration-200 ${
                  active ? 'border-blue-500 ring-4 ring-blue-500/20' : 'hover:-translate-y-1 hover:shadow-xl'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setDetailCandidate(c)}
                  aria-label={`Detail paslon nomor ${c.nomor_urut}`}
                  className="group block w-full text-left"
                >
                  <div className="poster-cover relative aspect-[3/4] overflow-hidden bg-slate-100">
                    {poster ? (
                      <img src={poster} alt={`Poster paslon nomor ${c.nomor_urut}`} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                    ) : (
                      <div className="poster-cover-placeholder flex h-full flex-col items-center justify-center gap-3 text-blue-700">
                        <ImageIcon size={34} />
                        <span className="text-center text-xs font-semibold">Poster belum ditambahkan</span>
                      </div>
                    )}
                    <span className="absolute left-3 top-3 flex h-9 min-w-9 items-center justify-center rounded-xl border border-white/70 bg-white/95 px-2 text-sm font-extrabold text-blue-700 shadow-lg sm:left-4 sm:top-4 sm:h-11 sm:min-w-11 sm:text-lg">
                      {c.nomor_urut}
                    </span>
                    {active && (
                      <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-1.5 text-[10px] font-bold text-white shadow-lg sm:right-4 sm:top-4 sm:px-3 sm:py-2 sm:text-xs">
                        <CheckCircle2 size={15} /> Dipilih
                      </span>
                    )}
                  </div>
                  <span className="poster-detail-action flex items-center justify-center gap-2 px-2 py-3 text-xs font-bold text-blue-700 transition group-hover:text-blue-900 sm:text-sm">
                    <Eye size={16} /> Detail paslon
                  </span>
                </button>
              </article>
            );
          })}
        </div>

        {detailCandidate && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6"
            onClick={() => setDetailCandidate(null)}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby={`candidate-detail-${detailCandidate.id}`}
              className="panel-card my-auto w-full max-w-4xl p-5 shadow-2xl sm:p-7"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-blue-700">Detail pasangan calon {detailCandidate.nomor_urut}</p>
                  <h2 id={`candidate-detail-${detailCandidate.id}`} className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
                    {detailCandidate.nama}{detailCandidate.wakil_nama ? ` & ${detailCandidate.wakil_nama}` : ''}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">{detailCandidate.kelas}{detailCandidate.wakil_kelas ? ` · ${detailCandidate.wakil_kelas}` : ''}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailCandidate(null)}
                  aria-label="Tutup detail paslon"
                  className="rounded-xl border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-50 hover:text-slate-800"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  { label: 'Foto ketua', name: detailCandidate.nama, src: detailCandidate.foto },
                  { label: 'Foto wakil', name: detailCandidate.wakil_nama || 'Wakil ketua', src: detailCandidate.wakil_foto },
                  { label: 'Foto bersama', name: `${detailCandidate.nama} & ${detailCandidate.wakil_nama || 'wakil'}`, src: detailCandidate.foto_pasangan },
                ].map((photo) => (
                  <figure key={photo.label} className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                    <div className="flex aspect-[4/3] items-center justify-center overflow-hidden bg-slate-100">
                      {photo.src
                        ? <img src={photo.src} alt={`${photo.label} ${photo.name}`} className="h-full w-full object-cover" />
                        : <div className="flex flex-col items-center gap-2 text-slate-400"><ImageIcon size={28} /><span className="text-xs">Foto belum tersedia</span></div>}
                    </div>
                    <figcaption className="p-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">{photo.label}</p>
                      <p className="mt-0.5 truncate text-sm font-semibold text-slate-800">{photo.name}</p>
                    </figcaption>
                  </figure>
                ))}
              </div>

              {detailCandidate.slogan && (
                <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-center text-sm font-medium italic text-amber-900">
                  “{detailCandidate.slogan}”
                </p>
              )}
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <h3 className="text-sm font-bold text-slate-800">Visi</h3>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">{detailCandidate.visi}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <h3 className="text-sm font-bold text-slate-800">Misi</h3>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">{detailCandidate.misi}</p>
                </div>
              </div>
              {detailCandidate.audio_url && (
                <div className="mt-4 rounded-2xl bg-blue-50 p-4">
                  <p className="mb-2 text-sm font-semibold text-blue-900">Slogan / pidato pasangan</p>
                  <audio controls preload="none" src={detailCandidate.audio_url} className="w-full" aria-label={`Pidato ${detailCandidate.nama}`} />
                </div>
              )}
              <div className="mt-6 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                <button type="button" onClick={() => setDetailCandidate(null)} className="action-secondary rounded-xl px-4 py-2.5 text-sm font-semibold">Tutup</button>
                <button
                  type="button"
                  onClick={() => { setSelected(detailCandidate); setDetailCandidate(null); }}
                  className="action-primary rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
                >
                  Pilih pasangan ini
                </button>
              </div>
            </section>
          </div>
        )}

        <div className="voter-action-bar sticky bottom-3 z-20 mt-8 flex flex-col gap-3 rounded-2xl p-3 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4">
          <div className="hidden min-w-0 sm:block">
            {selected ? (
              <>
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-700">Pasangan pilihanmu</p>
                <p className="mt-0.5 truncate text-sm font-bold text-slate-900">No. {selected.nomor_urut} · {selected.nama}</p>
              </>
            ) : (
              <>
                <p className="text-sm font-bold text-slate-900">Sudah menentukan pilihan?</p>
                <p className="text-xs text-slate-500">Pilih salah satu pasangan untuk melanjutkan.</p>
              </>
            )}
          </div>
          <button
            onClick={() => setConfirming(true)}
            disabled={!selected}
            className="action-primary flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 font-bold text-white disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto sm:min-w-64 sm:py-3.5"
          >
            <Vote size={19} /> {selected ? 'Lanjut konfirmasi suara' : 'Pilih kandidat terlebih dahulu'}
          </button>
        </div>

        <ConfirmModal
          open={confirming}
          title="Konfirmasi Suara"
          busy={busy}
          confirmLabel="Ya, Kirim Suara"
          cancelLabel="Periksa Lagi"
          description={
            selected ? (
              <span>
                Anda memilih <strong className="text-slate-200">No. {selected.nomor_urut} — {selected.nama}</strong> ({selected.kelas}).
                <br />
                <span className="text-red-400">Suara yang sudah dikirim tidak dapat diubah atau dibatalkan.</span>
              </span>
            ) : null
          }
          onConfirm={castVote}
          onCancel={() => setConfirming(false)}
        />
      </div>
    </div>
  );
}
