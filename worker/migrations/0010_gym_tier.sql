-- The gym's GymDesk tier (what features and how many members/staff its plan allows). See shared/tiers.ts.
-- Every gym that exists today stays on PRO, so nothing changes for them until the platform admin sets another tier.
ALTER TABLE gyms ADD COLUMN tier TEXT NOT NULL DEFAULT 'PRO' CHECK (tier IN ('STARTER', 'GROWTH', 'PRO'));
