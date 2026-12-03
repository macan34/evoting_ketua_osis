-- Run once on existing evoting_db installations before using the updated app.
ALTER TABLE candidates
  ADD COLUMN wakil_nama VARCHAR(100) DEFAULT NULL AFTER nama,
  ADD COLUMN wakil_kelas VARCHAR(30) DEFAULT NULL AFTER wakil_nama,
  ADD COLUMN slogan VARCHAR(255) DEFAULT NULL AFTER foto,
  ADD COLUMN audio_url VARCHAR(500) DEFAULT NULL AFTER slogan;
