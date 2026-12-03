-- Run once on existing evoting_db installations to add the candidate poster cover.
ALTER TABLE candidates
  ADD COLUMN poster_url VARCHAR(500) DEFAULT NULL AFTER foto_pasangan;
