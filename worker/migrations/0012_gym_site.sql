-- The gym's public website (/gym/:slug, Pro tier): the words and picture choices for every section, as one JSON document cleaned by
-- shared/site.ts (NULL until the owner saves it; the page then shows the defaults), and the photos the gym uploaded.
-- A photo's file lives in R2 at gyms/<gym_id>/website/<id>.webp (or .jpg); this row is the gym's list of them.
ALTER TABLE gyms ADD COLUMN site_json TEXT;
-- When the owner published the site. NULL: the public address shows nothing yet (the owner can still preview it).
ALTER TABLE gyms ADD COLUMN site_published_at TEXT;

CREATE TABLE gym_photos (
  id TEXT PRIMARY KEY,
  gym_id TEXT NOT NULL REFERENCES gyms(id),
  r2_key TEXT NOT NULL UNIQUE,
  bytes INTEGER NOT NULL,
  created_by TEXT REFERENCES users(id),
  created_at TEXT NOT NULL
);

CREATE INDEX gym_photos_gym ON gym_photos (gym_id, created_at);
