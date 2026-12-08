-- A fourth GymDesk tier, MAX (see shared/tiers.ts). The gyms.tier column has a CHECK that lists the tiers, and SQLite cannot change
-- a CHECK in place, so gyms is rebuilt with MAX added. Every column, default and value is copied across unchanged.
--
-- The tables that point at gyms have no ON DELETE actions, so dropping it deletes nothing from them. Foreign key checks are deferred to
-- the end of this migration: while gyms is missing the children dangle, and they are whole again once the rows are copied back
-- (the same approach as 0011).
PRAGMA defer_foreign_keys = on;

CREATE TABLE gyms_backup AS SELECT * FROM gyms;

DROP TABLE gyms;

CREATE TABLE gyms (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  phone TEXT,
  address TEXT,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  upi_id TEXT,
  grace_days INTEGER NOT NULL DEFAULT 3,
  joining_fee_paise INTEGER NOT NULL DEFAULT 0,
  checkin_enabled INTEGER NOT NULL DEFAULT 0,
  checkin_lat REAL,
  checkin_lng REAL,
  checkin_radius_m INTEGER,
  reminder_hour INTEGER NOT NULL DEFAULT 9,
  next_receipt_no INTEGER NOT NULL DEFAULT 1,
  next_request_no INTEGER NOT NULL DEFAULT 1,
  created_by TEXT,
  created_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'PAUSED', 'ARCHIVED')),
  status_reason TEXT,
  status_changed_at TEXT,
  saas_plan_name TEXT,
  valid_till TEXT,
  batches TEXT NOT NULL DEFAULT 'MORNING,EVENING',
  tier TEXT NOT NULL DEFAULT 'PRO' CHECK (tier IN ('STARTER', 'GROWTH', 'PRO', 'MAX')),
  site_json TEXT,
  site_published_at TEXT
);

INSERT INTO gyms (id, slug, name, phone, address, timezone, upi_id, grace_days, joining_fee_paise, checkin_enabled, checkin_lat, checkin_lng, checkin_radius_m, reminder_hour, next_receipt_no, next_request_no, created_by, created_at, status, status_reason, status_changed_at, saas_plan_name, valid_till, batches, tier, site_json, site_published_at)
SELECT id, slug, name, phone, address, timezone, upi_id, grace_days, joining_fee_paise, checkin_enabled, checkin_lat, checkin_lng, checkin_radius_m, reminder_hour, next_receipt_no, next_request_no, created_by, created_at, status, status_reason, status_changed_at, saas_plan_name, valid_till, batches, tier, site_json, site_published_at
FROM gyms_backup;

DROP TABLE gyms_backup;
