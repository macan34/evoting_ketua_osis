import { useState } from 'react';
import { UserSquare2, Vote } from 'lucide-react';
import { AuthProvider, useAuth } from './lib/auth';
import LoginVoter from './pages/LoginVoter';
import VotingBooth from './pages/VotingBooth';
import AdminLogin from './pages/AdminLogin';
import AdminPanel from './pages/AdminPanel';

type View = 'voter' | 'admin';

function Shell() {
  const { voter } = useAuth();
  const [view, setView] = useState<View>('voter');
  const [adminAuthed, setAdminAuthed] = useState(() => sessionStorage.getItem('evoting_admin') === '1');

  if (view === 'voter') {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className={`fixed right-4 z-30 ${voter ? 'bottom-24 sm:bottom-4' : 'top-4 md:bottom-4 md:top-auto'}`}>
          <button
            onClick={() => setView('admin')}
            className="flex items-center gap-2 rounded-full border border-slate-200 bg-white/95 px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-xl shadow-slate-200/70 backdrop-blur transition hover:-translate-y-0.5 hover:border-blue-300 hover:text-blue-600"
          >
            <UserSquare2 size={15} /> Panel Admin
          </button>
        </div>
        {voter ? <VotingBooth voter={voter} onVoted={() => {}} /> : <LoginVoter onDone={() => {}} />}
      </div>
    );
  }

  if (!adminAuthed) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="fixed bottom-4 right-4 z-30">
          <button
            onClick={() => setView('voter')}
            className="flex items-center gap-2 rounded-full border border-slate-200 bg-white/95 px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-xl shadow-slate-200/70 backdrop-blur transition hover:-translate-y-0.5 hover:border-blue-300 hover:text-blue-600"
          >
            <Vote size={15} /> Halaman Pemilih
          </button>
        </div>
        <AdminLogin onLogin={() => setAdminAuthed(true)} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="fixed bottom-4 right-4 z-30">
        <button
          onClick={() => setView('voter')}
          className="flex items-center gap-2 rounded-full border border-slate-200 bg-white/95 px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-xl shadow-slate-200/70 backdrop-blur transition hover:-translate-y-0.5 hover:border-blue-300 hover:text-blue-600"
        >
          <Vote size={15} /> Halaman Pemilih
        </button>
      </div>
      <AdminPanel
        onLogout={() => {
          sessionStorage.removeItem('evoting_admin');
          setAdminAuthed(false);
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  );
}
