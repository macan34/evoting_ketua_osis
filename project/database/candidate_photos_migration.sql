-- Run once on existing evoting_db installations to add candidate photo uploads.
ALTER TABLE candidates
  MODIFY foto VARCHAR(500) DEFAULT NULL,
  ADD COLUMN wakil_foto VARCHAR(500) DEFAULT NULL AFTER foto,
  ADD COLUMN foto_pasangan VARCHAR(500) DEFAULT NULL AFTER wakil_foto;
