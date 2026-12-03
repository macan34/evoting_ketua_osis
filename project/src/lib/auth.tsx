import { useEffect, useState, createContext, useContext, type ReactNode } from 'react';
import { api } from './types';
import type { Voter } from './types';

interface AuthCtx {
  voter: Voter | null;
  login: (v: Voter) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthCtx>({ voter: null, login: () => {}, logout: () => {} });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [voter, setVoter] = useState<Voter | null>(() => {
    try {
      const raw = sessionStorage.getItem('evoting_voter');
      return raw ? (JSON.parse(raw) as Voter) : null;
    } catch {
      return null;
    }
  });

  const login = (v: Voter) => {
    sessionStorage.setItem('evoting_voter', JSON.stringify(v));
    setVoter(v);
  };

  const logout = () => {
    sessionStorage.removeItem('evoting_voter');
    setVoter(null);
  };

  return <AuthContext.Provider value={{ voter, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
