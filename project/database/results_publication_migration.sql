-- Run once on existing evoting_db installations to add public result settings.
ALTER TABLE settings
  ADD COLUMN hasil_publikasi ENUM('langsung','setelah_ditutup') NOT NULL DEFAULT 'setelah_ditutup'
  AFTER status_pemilihan;
