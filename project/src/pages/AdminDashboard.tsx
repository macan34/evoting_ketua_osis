import { useEffect, useState } from 'react';
import { Activity, BarChart3, CheckCircle2, Clock3, Users, Vote, XCircle } from 'lucide-react';
import { api } from '../lib/types';
import type { DashboardStats } from '../lib/types';
import StatCard from '../components/StatCard';

const chartColors = ['#2563eb', '#10b981', '#f59e0b', '#8b5cf6', '#f43f5e', '#06b6d4'];

function ParticipationRing({ percent }: { percent: number }) {
  const radius = 43;
  const circumference = 2 * Math.PI * radius;
  const progress = (Math.min(100, Math.max(0, percent)) / 100) * circumference;

  return (
    <div className="relative mx-auto h-36 w-36 shrink-0">
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" role="img" aria-label={`Partisipasi ${percent}%`}>
        <circle cx="50" cy="50" r={radius} fill="none" stroke="#e8eef6" strokeWidth="9" />
        <circle
          cx="50" cy="50" r={radius} fill="none" stroke="#2563eb" strokeWidth="9"
          strokeDasharray={`${progress} ${circumference - progress}`}
          strokeLinecap="round" className="transition-all duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold tracking-tight text-slate-900">{percent}%</span>
        <span className="text-xs font-medium text-slate-500">partisipasi</span>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = () =>
      api<{ dashboard: DashboardStats }>('/index.php?endpoint=dashboard')
        .then((data) => {
          if (!active) return;
          setStats(data.dashboard);
          setError(null);
        })
        .catch((err) => {
          if (active) setError(err instanceof Error ? err.message : 'Gagal memuat data.');
        });
    load();
    const timer = window.setInterval(load, 15000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  if (error && !stats) {
    return <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">{error}</p>;
  }
  if (!stats) {
    return <div className="panel-card animate-pulse p-8 text-sm text-slate-500">Memuat statistik pemilihan...</div>;
  }

  const participation = Math.min(100, Math.max(0, stats.persentase));
  const maximum = Math.max(1, ...stats.hasil_kandidat.map((item) => Number(item.jumlah_suara)));
  const sortedCandidates = [...stats.hasil_kandidat].sort(
    (first, second) => Number(second.jumlah_suara) - Number(first.jumlah_suara),
  );

  return (
    <div className="space-y-6 sm:space-y-8">
      <section className="dashboard-hero overflow-hidden rounded-3xl p-6 text-white sm:p-8">
        <div className="relative z-10 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-2 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide text-white/90">
              <Activity size={14} /> RINGKASAN PEMILIHAN
            </p>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Dashboard Admin</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-blue-50 sm:text-base">
              Pantau partisipasi pemilih dan perolehan suara kandidat dalam satu tampilan.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-medium text-white/90 backdrop-blur">
            <Clock3 size={15} /> Diperbarui otomatis tiap 15 detik
          </div>
        </div>
      </section>

      {error && <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{error} Menampilkan data terakhir yang berhasil dimuat.</p>}

      <section aria-label="Statistik pemilihan" className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
        <StatCard title="Total Pemilih" value={stats.total_pemilih} suffix="orang" icon={<Users size={20} />} accent="bg-blue-600" />
        <StatCard title="Sudah Memilih" value={stats.sudah_memilih} suffix="orang" icon={<CheckCircle2 size={20} />} accent="bg-emerald-600" />
        <StatCard title="Belum Memilih" value={stats.belum_memilih} suffix="orang" icon={<XCircle size={20} />} accent="bg-amber-500" />
        <StatCard title="Suara Masuk" value={stats.total_suara} suffix="suara" icon={<Vote size={20} />} accent="bg-violet-600" />
      </section>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(280px,0.8fr)]">
        <div className="panel-card min-w-0 p-5 sm:p-7">
          <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <BarChart3 size={20} className="text-blue-600" /> Perolehan Suara Kandidat
              </h3>
              <p className="mt-1 text-sm text-slate-500">Perbandingan suara masuk setiap pasangan calon.</p>
            </div>
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              {stats.total_suara} suara
            </span>
          </div>

          {sortedCandidates.length > 0 ? (
            <div className="space-y-5">
              {sortedCandidates.map((candidate, index) => {
                const votes = Number(candidate.jumlah_suara);
                const width = (votes / maximum) * 100;
                return (
                  <div key={candidate.id} className="min-w-0">
                    <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold"
                          style={{ color: chartColors[index % chartColors.length], backgroundColor: `${chartColors[index % chartColors.length]}14` }}
                        >
                          {candidate.nomor_urut}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-800">{candidate.nama}</p>
                          {candidate.wakil_nama && <p className="truncate text-xs text-slate-500">Wakil: {candidate.wakil_nama}</p>}
                        </div>
                      </div>
                      <span className="shrink-0 font-bold text-slate-800">{votes} <span className="font-normal text-slate-500">suara</span></span>
                    </div>
                    <div
                      className="h-3 overflow-hidden rounded-full bg-slate-100"
                      role="progressbar"
                      aria-label={`Suara pasangan nomor ${candidate.nomor_urut}`}
                      aria-valuemin={0}
                      aria-valuemax={maximum}
                      aria-valuenow={votes}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{ width: `${width}%`, backgroundColor: chartColors[index % chartColors.length] }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">Belum ada data kandidat untuk ditampilkan.</p>
          )}
        </div>

        <div className="panel-card flex flex-col items-center justify-center p-5 text-center sm:p-7">
          <div className="mb-5 w-full text-left">
            <h3 className="text-lg font-bold text-slate-900">Partisipasi Pemilih</h3>
            <p className="mt-1 text-sm text-slate-500">Persentase pemilih yang sudah menggunakan hak suara.</p>
          </div>
          <ParticipationRing percent={participation} />
          <div className="mt-5 grid w-full grid-cols-2 gap-3">
            <div className="rounded-xl bg-emerald-50 p-3">
              <p className="text-xl font-bold text-emerald-700">{stats.sudah_memilih}</p>
              <p className="mt-0.5 text-xs font-medium text-emerald-700/80">Sudah memilih</p>
            </div>
            <div className="rounded-xl bg-amber-50 p-3">
              <p className="text-xl font-bold text-amber-700">{stats.belum_memilih}</p>
              <p className="mt-0.5 text-xs font-medium text-amber-700/80">Belum memilih</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
