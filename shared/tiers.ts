/* The GymDesk plans a gym can be on, and what each one allows. This is the single source of truth:
 * the Worker enforces it, the staff app shows it, and the marketing page reads its prices from here.
 * Sign-up, plans, payments, dues, follow-ups and the morning and evening reminders belong to every tier. */

export const TIERS = ["STARTER", "GROWTH", "PRO", "MAX"] as const;
export type Tier = (typeof TIERS)[number];

/** What a tier can switch on or off. The staff and member limits are separate numbers on the tier. */
export const TIER_FEATURES = ["checkin", "reports", "auditLog", "monthlyBackup", "website", "websiteEdit", "billPhotos"] as const;
export type TierFeature = (typeof TIER_FEATURES)[number];

export interface TierSpec {
  label: string;
  priceRupeesPerMonth: number;
  /** Members the gym may hold at once: joined plus waiting at the desk. */
  memberLimit: number;
  /** Staff accounts besides the owner. 0 means the owner only; `null` means no limit. */
  staffLimit: number | null;
  features: Record<TierFeature, boolean>;
}

export const TIER_SPECS: Record<Tier, TierSpec> = {
  STARTER: { label: "Starter", priceRupeesPerMonth: 199, memberLimit: 50, staffLimit: 0, features: { checkin: false, reports: false, auditLog: false, monthlyBackup: false, website: false, websiteEdit: false, billPhotos: false } },
  GROWTH: { label: "Growth", priceRupeesPerMonth: 299, memberLimit: 200, staffLimit: 3, features: { checkin: true, reports: true, auditLog: false, monthlyBackup: false, website: false, websiteEdit: false, billPhotos: false } },
  PRO: { label: "Pro", priceRupeesPerMonth: 449, memberLimit: 400, staffLimit: null, features: { checkin: true, reports: true, auditLog: true, monthlyBackup: true, website: true, websiteEdit: false, billPhotos: false } },
  MAX: { label: "Max", priceRupeesPerMonth: 599, memberLimit: 1000, staffLimit: null, features: { checkin: true, reports: true, auditLog: true, monthlyBackup: true, website: true, websiteEdit: true, billPhotos: true } },
};

export const FEATURE_LABEL: Record<TierFeature, string> = {
  checkin: "Check-in",
  reports: "Reports and CSV export",
  auditLog: "Audit log",
  monthlyBackup: "Monthly data backup",
  website: "Gym website",
  websiteEdit: "Website editing",
  billPhotos: "Bill photos",
};

export function isTier(value: unknown): value is Tier {
  return (TIERS as readonly unknown[]).includes(value);
}

export function tierAllows(tier: Tier, feature: TierFeature): boolean {
  return TIER_SPECS[tier].features[feature];
}

/** The cheapest tier that has the feature, for the "available in" line. */
export function lowestTierWith(feature: TierFeature): Tier {
  return TIERS.find((t) => tierAllows(t, feature)) ?? TIERS[TIERS.length - 1];
}

/** A gym's plan as the staff app needs it: what it may use and how much of it is used. */
export interface PlanInfo {
  tier: Tier;
  label: string;
  memberLimit: number;
  staffLimit: number | null;
  features: Record<TierFeature, boolean>;
  members: number;
  staff: number;
}

export function planInfoOf(tier: Tier, usage: { members: number; staff: number }): PlanInfo {
  const spec = TIER_SPECS[tier];
  return { tier, label: spec.label, memberLimit: spec.memberLimit, staffLimit: spec.staffLimit, features: spec.features, ...usage };
}
