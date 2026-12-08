-- A notice the platform admin writes for one group of people (gym owners, or the CTO). It opens as a bottom sheet the next time the
-- person opens the app, and stops appearing for them once they tap OK (one announcement_seen row per person).
CREATE TABLE announcements (
  id TEXT PRIMARY KEY,
  audience TEXT NOT NULL CHECK (audience IN ('OWNERS', 'CTO')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  created_by TEXT REFERENCES users(id),
  created_at TEXT NOT NULL
);
CREATE INDEX announcements_audience ON announcements (audience, created_at);

CREATE TABLE announcement_seen (
  announcement_id TEXT NOT NULL REFERENCES announcements(id),
  user_id TEXT NOT NULL REFERENCES users(id),
  seen_at TEXT NOT NULL,
  PRIMARY KEY (announcement_id, user_id)
);
