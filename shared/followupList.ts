/* Which follow-ups the desk still needs to see, and how they are shown: one line per member.
 * The cron makes a row for every reminder (ends in 5 days, ends tomorrow, payment pending...), so a member can have several
 * rows for one job ("get them to renew"). The list hides rows whose job is already done (renewed, paid, came back) and
 * shows each member once, with the newest reason. Nothing is deleted: this is only how the rows are read. */
import type { IsoDate } from "./dates.ts";
import type { MemberStatus } from "./constants.ts";
import type { Paise } from "./money.ts";
import type { ReminderType } from "./reminders.ts";

/** Reminders that are about the same job. A member has at most one open row per group. */
export type ReminderGroup = "RENEWAL" | "DUES" | "NO_SHOW" | "LEAD";

const GROUP: Record<ReminderType, ReminderGroup> = {
  EXPIRY_M5: "RENEWAL",
  EXPIRY_M1: "RENEWAL",
  EXPIRY_0: "RENEWAL",
  EXPIRED_P3: "RENEWAL",
  RENEW_P7: "RENEWAL",
  RENEW_P15: "RENEWAL",
  DUES: "DUES",
  NO_SHOW: "NO_SHOW",
  LEAD: "LEAD",
};

export function reminderGroup(type: ReminderType): ReminderGroup {
  return GROUP[type];
}

/** When two rows are from the same day, the one nearer the top here is shown. */
const URGENCY: readonly ReminderType[] = ["EXPIRY_0", "EXPIRY_M1", "EXPIRY_M5", "EXPIRED_P3", "RENEW_P7", "RENEW_P15", "DUES", "NO_SHOW", "LEAD"];

export interface FollowupRow {
  type: ReminderType;
  forDate: IsoDate;
  subscriptionId: string | null;
}

/** What is true about the member today. */
export interface MemberFacts {
  status: MemberStatus;
  /** The last plan in the member's chain of plans; a renewal replaces it. */
  chainEndId: string | null;
  duePaise: Paise;
  lastVisit: IsoDate | null;
  active: boolean;
}

/** False once the reason for the row is gone: the plan was renewed, the dues are paid, the member came back or joined. */
export function stillNeeded(row: FollowupRow, facts: MemberFacts): boolean {
  switch (reminderGroup(row.type)) {
    case "RENEWAL":
      return row.subscriptionId == null || row.subscriptionId === facts.chainEndId;
    case "DUES":
      return facts.duePaise > 0;
    case "NO_SHOW":
      return facts.active && (facts.lastVisit == null || facts.lastVisit < row.forDate);
    case "LEAD":
      return facts.status === "LEAD";
  }
}

function isNewer(a: FollowupRow, b: FollowupRow): boolean {
  if (a.forDate !== b.forDate) return a.forDate > b.forDate;
  return URGENCY.indexOf(a.type) < URGENCY.indexOf(b.type);
}

/** The row to show for a member who has several: the newest, and on the same day the most urgent. */
export function headline<T extends FollowupRow>(rows: readonly T[]): T {
  return rows.reduce((best, row) => (isNewer(row, best) ? row : best));
}

/** One row per key, keeping the headline of each. Rows come back in the order of their newest date, newest first. */
export function onePerKey<T extends FollowupRow>(rows: readonly T[], keyOf: (row: T) => string): T[] {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const key = keyOf(row);
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  return [...groups.values()].map(headline).sort((a, b) => (a.forDate === b.forDate ? 0 : a.forDate < b.forDate ? 1 : -1));
}
