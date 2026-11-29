-- No two links with the same channel, type, label and page (the admin API returns the existing link instead).
CREATE UNIQUE INDEX IF NOT EXISTS links_same ON links (channel, kind, label, target);
