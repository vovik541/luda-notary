-- "Forgot password": a new password emailed to Liudmyla, valid for one hour next to the current one (api/auth.ts).
ALTER TABLE admin ADD COLUMN pending_hash TEXT NOT NULL DEFAULT '';
ALTER TABLE admin ADD COLUMN pending_salt TEXT NOT NULL DEFAULT '';
ALTER TABLE admin ADD COLUMN pending_until INTEGER NOT NULL DEFAULT 0;
ALTER TABLE admin ADD COLUMN reset_at INTEGER NOT NULL DEFAULT 0;
