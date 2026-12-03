import { useState } from 'react';
import { BarChart3, LayoutDashboard, LogOut, Settings, Users, UserSquare2 } from 'lucide-react';
import AdminDashboard from './AdminDashboard';
import AdminCandidates from './AdminCandidates';
import AdminVoters from './AdminVoters';
import AdminSettings from './AdminSettings';
import QuickCount from './QuickCount';

export type AdminTab = 'dashboard' | 'candidates' | 'voters' | 'settings' | 'quickcount';

const TABS: { key: AdminTab; label: string; icon: React.ReactNode }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={17} /> },
  { key: 'candidates', label: 'Kandidat', icon: <UserSquare2 size={17} /> },
  { key: 'voters', label: 'Pemilih & RFID', icon: <Users size={17} /> },
  { key: 'settings', label: 'Pengaturan', icon: <Settings size={17} /> },
  { key: 'quickcount', label: 'Quick Count', icon: <BarChart3 size={17} /> },
];

export default function AdminPanel({ onLogout }: { onLogout: () => void }) {
  const [tab, setTab] = useState<AdminTab>('dashboard');

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur">
        <div className="flex h-[68px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3 md:w-60">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md shadow-blue-200">
              <UserSquare2 size={19} />
            </span>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-slate-900">E-Voting OSIS</h1>
              <p className="text-xs text-slate-500">Ruang administrasi</p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> Panel Admin
          </div>
          <button
            onClick={onLogout}
            className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
          >
            <LogOut size={15} /> <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>
      </header>

      <aside className="hidden md:fixed md:inset-y-[68px] md:left-0 md:z-30 md:flex md:w-64 md:flex-col md:border-r md:border-slate-200 md:bg-white md:px-4 md:py-6">
        <p className="mb-3 px-3 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-400">Menu utama</p>
        <nav className="space-y-1">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-semibold transition-all duration-200 ${
                tab === t.key
                  ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-100'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
              }`}
            >
              {t.icon}<span>{t.label}</span>
            </button>
          ))}
        </nav>
        <div className="mt-auto rounded-2xl bg-slate-50 p-4">
          <p className="text-xs font-semibold text-slate-700">Pemilihan yang tertib</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">Pastikan data pasangan dan pemilih sudah diperiksa sebelum pemungutan suara.</p>
        </div>
      </aside>

      <nav aria-label="Navigasi admin" className="flex gap-2 overflow-x-auto border-b border-slate-200 bg-white px-4 py-3 md:hidden">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition ${
              tab === t.key ? 'bg-blue-600 text-white shadow-sm' : 'bg-slate-50 text-slate-600 hover:bg-blue-50'
            }`}
          >
            {t.icon}{t.label}
          </button>
        ))}
      </nav>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 md:ml-64 md:px-7">
        {tab === 'dashboard' && <AdminDashboard />}
        {tab === 'candidates' && <AdminCandidates />}
        {tab === 'voters' && <AdminVoters />}
        {tab === 'settings' && <AdminSettings />}
        {tab === 'quickcount' && <QuickCount />}
      </main>
    </div>
  );
}
