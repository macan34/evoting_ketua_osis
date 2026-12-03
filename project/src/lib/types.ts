export interface Voter {
  id: number;
  nama: string;
  kelas: string;
  token: string;
  rfid_uid: string | null;
  status_memilih: 0 | 1;
}

export interface Candidate {
  id: number;
  nomor_urut: number;
  nama: string;
  wakil_nama: string | null;
  wakil_kelas: string | null;
  kelas: string;
  foto: string | null;
  wakil_foto: string | null;
  foto_pasangan: string | null;
  poster_url: string | null;
  slogan: string | null;
  audio_url: string | null;
  visi: string;
  misi: string;
  jumlah_suara?: number;
  persentase?: number;
}

export interface QuickCountResult extends Candidate {
  jumlah_suara: number;
  persentase: number;
}

export type ElectionStatus = 'dibuka' | 'ditutup';
export type ResultPublicationMode = 'langsung' | 'setelah_ditutup';

export interface PublishedWinner {
  id: number;
  nomor_urut: number;
  nama: string;
  wakil_nama: string | null;
  kelas: string;
  foto: string | null;
  foto_pasangan: string | null;
  poster_url: string | null;
}

export interface PublishedElectionResults {
  published: boolean;
  status_pemilihan: ElectionStatus;
  winners: PublishedWinner[];
}

export interface DashboardStats {
  total_pemilih: number;
  sudah_memilih: number;
  belum_memilih: number;
  total_suara: number;
  persentase: number;
  hasil_kandidat: Array<{
    id: number;
    nomor_urut: number;
    nama: string;
    wakil_nama: string | null;
    foto: string | null;
    jumlah_suara: number;
  }>;
}

export const API_BASE = '/api';

export async function api<T = unknown>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  const data = await res.json().catch(() => ({ success: false, message: 'Respons server tidak valid.' }));
  if (!res.ok || data.success === false) {
    throw new Error(data.message || `Permintaan gagal (${res.status}).`);
  }
  return data as T;
}
