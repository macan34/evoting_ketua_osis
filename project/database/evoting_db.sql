-- =====================================================================
-- E-VOTING PEMILIHAN KETUA ORGANISASI SEKOLAH
-- Database: evoting_db  (MySQL, ENGINE=InnoDB, CHARSET=utf8mb4)
-- Jalankan di phpMyAdmin (tab SQL) atau MySQL CLI:
--   mysql -u root -p < evoting_db.sql
-- =====================================================================

DROP DATABASE IF EXISTS evoting_db;
CREATE DATABASE evoting_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE evoting_db;

-- ---------------------------------------------------------------------
-- Tabel admins
-- password di-hash password_hash() PHP (bcrypt) / MySQL via PHP.
-- Akun awal: username "admin", password "admin123"
-- (hash bcrypt di bawah = "admin123")
-- ---------------------------------------------------------------------
CREATE TABLE admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO admins (username, password) VALUES
('admin', '$2y$10$ZxAoPz5zVO/4zTf0BPCkauVIpXRzLJf9jMk0Ux7FSIp3E0DWGeT1W');

-- ---------------------------------------------------------------------
-- Tabel candidates
-- ---------------------------------------------------------------------
CREATE TABLE candidates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nomor_urut INT NOT NULL,
  nama VARCHAR(100) NOT NULL,
  wakil_nama VARCHAR(100) DEFAULT NULL,
  wakil_kelas VARCHAR(30) DEFAULT NULL,
  kelas VARCHAR(30) NOT NULL,
  foto VARCHAR(500) DEFAULT NULL,
  wakil_foto VARCHAR(500) DEFAULT NULL,
  foto_pasangan VARCHAR(500) DEFAULT NULL,
  poster_url VARCHAR(500) DEFAULT NULL,
  slogan VARCHAR(255) DEFAULT NULL,
  audio_url VARCHAR(500) DEFAULT NULL,
  visi TEXT NOT NULL,
  misi TEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO candidates (nomor_urut, nama, kelas, foto, visi, misi) VALUES
(1, 'Ahmad Fauzan Rizky', 'XI IPA 1', 'https://images.pexels.com/photos/39714941/pexels-photo-39714941.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
 'Menjadikan OSIS sebagai wadah kreativitas dan tanggung jawab yang melahirkan generasi disiplin, berkarakter, dan berprestasi.',
 '1. Menerbitkan karya siswa setiap bulan.\n2. Membangun budaya disiplin dan kebersamaan.\n3. Memperluas kegiatan ekstrakurikuler dan lomba antar kelas.'),
(2, 'Bunga Lestari', 'XI IPS 2', 'https://images.pexels.com/photos/32292198/pexels-photo-32292198.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
 'Mewujudkan sekolah yang asri, kolaboratif, dan aktif dengan melibatkan seluruh siswa dalam setiap program kegiatan.',
 '1. Program sekolah bersih dan hijau.\n2. Festival seni dan budaya tahunan.\n3. Diskusi terbuka bulanan antara OSIS dan siswa.'),
(3, 'Citra Nur Amelia', 'XI IPA 2', 'https://images.pexels.com/photos/20183907/pexels-photo-20183907.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
 'Membangun OSIS yang transparan, progresif, dan peduli terhadap aspirasi seluruh siswa tanpa terkecuali.',
 '1. Kotak aspirasi digital yang responsif.\n2. Kelas belajar teman sebaya gratis.\n3. Gelar karya prestasi siswa setiap semester.');

-- ---------------------------------------------------------------------
-- Tabel voters
-- status_memilih: 0 = Belum Memilih, 1 = Sudah Memilih
-- rfid_uid boleh NULL (siswa hanya memakai token).
-- ---------------------------------------------------------------------
CREATE TABLE voters (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  kelas VARCHAR(30) NOT NULL,
  token VARCHAR(50) NOT NULL UNIQUE,
  rfid_uid VARCHAR(100) UNIQUE NULL,
  status_memilih TINYINT(1) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO voters (nama, kelas, token, rfid_uid, status_memilih) VALUES
('Dewi Santika',   'X IPA 1',  'EVT-4F2A81K9', '04:A2:1B:3C', 0),
('Raka Pratama',   'X IPA 2',  'EVT-8D31LQ07', NULL,          0),
('Nadia Putri M.', 'XII IPS 1','EVT-Q92ZX55M', '04:FE:09:77', 0),
('Bayu Setiawan',  'XI IPA 3', 'EVT-T61BN83R', NULL,          0);

-- ---------------------------------------------------------------------
-- Tabel votes  (voter_id UNIQUE => anti double voting di level DB)
-- ---------------------------------------------------------------------
CREATE TABLE votes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  voter_id INT NOT NULL UNIQUE,
  candidate_id INT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_votes_voter FOREIGN KEY (voter_id) REFERENCES voters(id),
  CONSTRAINT fk_votes_candidate FOREIGN KEY (candidate_id) REFERENCES candidates(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------------
-- Tabel settings
-- ---------------------------------------------------------------------
CREATE TABLE settings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  status_pemilihan ENUM('dibuka','ditutup') NOT NULL DEFAULT 'ditutup',
  hasil_publikasi ENUM('langsung','setelah_ditutup') NOT NULL DEFAULT 'setelah_ditutup'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO settings (id, status_pemilihan) VALUES (1, 'ditutup');
