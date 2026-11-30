/* Product rules shared by the API, the cron and the web app. */

export const DEFAULT_TIME_ZONE = "Asia/Kolkata";
export const DEFAULT_GRACE_DAYS = 3;
export const DEFAULT_REMINDER_HOUR = 9;
/** A self-registration nobody activates within this many days becomes a lead. */
export const PENDING_EXPIRY_DAYS = 7;
export const CLAIM_LINK_DAYS = 7;
export const SESSION_DAYS = 30;
/** A member with a live plan who has not checked in for this many days is a churn risk. */
export const NO_SHOW_DAYS = 10;
/** Expiring soon = ends within this many days. */
export const EXPIRING_WINDOW_DAYS = 7;
/** How far back the follow-up list looks for rows nobody has handled. */
export const FOLLOWUP_LOOKBACK_DAYS = 30;
/** The evening follow-up push goes out from this hour (gym time); an hourly run that missed it may still send until the last hour. */
export const EVENING_NUDGE_HOUR = 19;
export const EVENING_NUDGE_LAST_HOUR = 21;
export const MAX_GRACE_DAYS = 30;
export const MAX_FREEZE_DAYS = 180;
/** Default radius for the optional location check on check-in. */
export const DEFAULT_CHECKIN_RADIUS_M = 150;

export const STAFF_ROLES = ["OWNER", "MANAGER", "TRAINER"] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];
/** Roles a gym owner can give. Each gym has one owner, set by the platform admin at onboarding. */
export const TEAM_ROLES = ["MANAGER", "TRAINER"] as const satisfies readonly StaffRole[];
export type TeamRole = (typeof TEAM_ROLES)[number];

export const PAYMENT_MODES = ["CASH", "UPI", "CARD"] as const;
export type PaymentMode = (typeof PAYMENT_MODES)[number];

export const MEMBER_STATUSES = ["PENDING", "JOINED", "LEAD", "REJECTED"] as const;
export type MemberStatus = (typeof MEMBER_STATUSES)[number];

export const PLAN_KINDS = ["MEMBERSHIP", "PT"] as const;
export type PlanKind = (typeof PLAN_KINDS)[number];

export const GENDERS = ["MALE", "FEMALE", "OTHER"] as const;
export type Gender = (typeof GENDERS)[number];

/** The time of day a member usually trains. */
export const BATCHES = ["MORNING", "AFTERNOON", "EVENING", "NIGHT"] as const;
export type Batch = (typeof BATCHES)[number];
export const BATCH_LABEL: Record<Batch, string> = { MORNING: "Morning", AFTERNOON: "Afternoon", EVENING: "Evening", NIGHT: "Night" };
/** What a new gym runs until its owner changes it in Settings. */
export const DEFAULT_BATCHES: readonly Batch[] = ["MORNING", "EVENING"];

/** Reads the comma-separated list kept in the database, in the usual morning-to-night order, ignoring anything unknown. */
export function parseBatches(stored: string | null | undefined): Batch[] {
  const wanted = new Set((stored ?? "").split(","));
  const batches = BATCHES.filter((b) => wanted.has(b));
  return batches.length > 0 ? batches : [...DEFAULT_BATCHES];
}

/** The choices a form offers: the gym's batches, plus the one the member already has if the gym no longer runs it. */
export function batchChoices(gymBatches: readonly Batch[], current: Batch | null | undefined): Batch[] {
  const all = current && !gymBatches.includes(current) ? [...gymBatches, current] : [...gymBatches];
  return BATCHES.filter((b) => all.includes(b));
}

export const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/;
