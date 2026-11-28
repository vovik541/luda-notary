-- Short links and their clicks (admin page /admin/). Applied with `npm run db:migrate:local` / `npm run db:migrate`.
-- No personal data: a click is a time, a California calendar day, a country code and a device class. No IP, no cookie.
CREATE TABLE links (
  id         INTEGER PRIMARY KEY,
  slug       TEXT    NOT NULL UNIQUE,          -- the part after /go/
  channel    TEXT    NOT NULL,                 -- e.g. instagram
  kind       TEXT    NOT NULL DEFAULT '',      -- e.g. post, story, bio
  label      TEXT    NOT NULL DEFAULT '',      -- e.g. 24
  target     TEXT    NOT NULL DEFAULT '/',     -- a path on this site, optionally with #anchor
  created_at INTEGER NOT NULL,                 -- unix ms
  archived   INTEGER NOT NULL DEFAULT 0        -- hidden from the list; the link keeps redirecting and counting
);

CREATE TABLE clicks (
  id      INTEGER PRIMARY KEY,
  link_id INTEGER NOT NULL REFERENCES links(id),
  at      INTEGER NOT NULL,                    -- unix ms
  day     TEXT    NOT NULL,                    -- YYYY-MM-DD in America/Los_Angeles
  country TEXT    NOT NULL DEFAULT '',
  device  TEXT    NOT NULL DEFAULT ''          -- mobile | desktop
);

CREATE INDEX clicks_day_link ON clicks(day, link_id);
