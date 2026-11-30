-- A gym may hold several members with the same phone number (a family sharing one, say). Only the member's
-- Gmail stays unique per gym (idx_members_gym_invite_email) and one member per Google account (gym_id, user_id).
-- SQLite cannot drop a table-level UNIQUE, so members is rebuilt without UNIQUE (gym_id, phone).
--
-- The tables that point at members have no ON DELETE actions, so dropping it deletes nothing from them. Foreign key
-- checks are deferred to the end of this migration: while members is missing the children dangle, and they are
-- whole again once the rows are copied back into the new members table.
PRAGMA defer_foreign_keys = on;

CREATE TABLE members_backup AS SELECT * FROM members;

DROP TABLE members;

CREATE TABLE members (
  id TEXT PRIMARY KEY,
  gym_id TEXT NOT NULL REFERENCES gyms(id),
  user_id TEXT REFERENCES users(id),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  dob TEXT,
  gender TEXT CHECK (gender IN ('MALE', 'FEMALE', 'OTHER')),
  emergency_name TEXT,
  emergency_phone TEXT,
  guardian_name TEXT,
  guardian_phone TEXT,
  source TEXT NOT NULL CHECK (source IN ('QR', 'DESK')),
  status TEXT NOT NULL CHECK (status IN ('PENDING', 'JOINED', 'LEAD', 'REJECTED')),
  request_no INTEGER,
  rejected_reason TEXT,
  archived_at TEXT,
  archived_reason TEXT,
  consent_at TEXT,
  anonymised_at TEXT,
  created_by TEXT,
  created_at TEXT NOT NULL,
  invite_email TEXT,
  batch TEXT CHECK (batch IS NULL OR batch IN ('MORNING', 'AFTERNOON', 'EVENING', 'NIGHT')),
  UNIQUE (gym_id, user_id)
);

INSERT INTO members (id, gym_id, user_id, name, phone, dob, gender, emergency_name, emergency_phone, guardian_name, guardian_phone, source, status, request_no, rejected_reason, archived_at, archived_reason, consent_at, anonymised_at, created_by, created_at, invite_email, batch)
SELECT id, gym_id, user_id, name, phone, dob, gender, emergency_name, emergency_phone, guardian_name, guardian_phone, source, status, request_no, rejected_reason, archived_at, archived_reason, consent_at, anonymised_at, created_by, created_at, invite_email, batch
FROM members_backup;

DROP TABLE members_backup;

CREATE INDEX idx_members_gym_status ON members (gym_id, status);
CREATE INDEX idx_members_gym_phone ON members (gym_id, phone);
CREATE UNIQUE INDEX idx_members_gym_invite_email ON members (gym_id, invite_email) WHERE invite_email IS NOT NULL;
CREATE INDEX idx_members_invite_email ON members (invite_email) WHERE invite_email IS NOT NULL;
