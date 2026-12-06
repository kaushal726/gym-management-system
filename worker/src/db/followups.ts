/* Reading the follow-up rows: only the ones the desk still needs, one line per member. See shared/followupList.ts. */
import { FOLLOWUP_LOOKBACK_DAYS } from "../../../shared/constants.ts";
import { addDays, type IsoDate } from "../../../shared/dates.ts";
import { onePerKey, stillNeeded, type MemberFacts } from "../../../shared/followupList.ts";
import type { ReminderType } from "../../../shared/reminders.ts";
import type { GymRow } from "./rows.ts";
import { loadRoster, type RosterEntry } from "./queries.ts";

const DONE_LIST_LIMIT = 300;

export interface FollowupDbRow {
  id: string;
  type: ReminderType;
  for_date: IsoDate;
  subscription_id: string | null;
  push_failed: number;
  contacted_at: string | null;
  contacted_by_name: string | null;
  note: string | null;
  member_id: string;
  member_name: string;
  member_phone: string;
}

export function factsOf(entry: RosterEntry): MemberFacts {
  const { membership } = entry.standing;
  return {
    status: entry.member.status,
    chainEndId: membership.chainEnd?.id ?? null,
    duePaise: entry.standing.duePaise,
    lastVisit: entry.lastVisit,
    active: membership.state === "ACTIVE",
  };
}

/** Follow-up rows of the last FOLLOWUP_LOOKBACK_DAYS days, with who they are about. Archived and deleted members are left out. */
export async function loadFollowupRows(db: D1Database, gymId: string, today: IsoDate, done: boolean): Promise<FollowupDbRow[]> {
  const result = await db
    .prepare(
      `SELECT f.*, m.name AS member_name, m.phone AS member_phone, u.name AS contacted_by_name FROM followups f JOIN members m ON m.id = f.member_id
       LEFT JOIN users u ON u.id = f.contacted_by
       WHERE f.gym_id = ?1 AND f.for_date >= ?2 AND m.anonymised_at IS NULL AND m.archived_at IS NULL AND (f.contacted_at IS ${done ? "NOT NULL" : "NULL"})
       ORDER BY f.for_date DESC${done ? ` LIMIT ${DONE_LIST_LIMIT}` : ""}`,
    )
    .bind(gymId, addDays(today, -FOLLOWUP_LOOKBACK_DAYS))
    .all<FollowupDbRow>();
  return result.results;
}

const camel = (r: FollowupDbRow) => ({ ...r, forDate: r.for_date, subscriptionId: r.subscription_id });

/** To do: rows whose reason still holds, one per member (the newest). */
export function collapseOpen(rows: readonly FollowupDbRow[], roster: ReadonlyMap<string, RosterEntry>): FollowupDbRow[] {
  const needed = rows.filter((r) => {
    const entry = roster.get(r.member_id);
    return entry != null && stillNeeded(camel(r), factsOf(entry));
  });
  return onePerKey(needed.map(camel), (r) => r.member_id);
}

/** Done: rows marked together (same moment, same member) show once. Older rows marked one by one stay as they were. */
export function collapseDone(rows: readonly FollowupDbRow[]): FollowupDbRow[] {
  return onePerKey(rows.map(camel), (r) => `${r.member_id}|${r.contacted_at}`);
}

export const rosterByMember = (roster: readonly RosterEntry[]): Map<string, RosterEntry> => new Map(roster.map((e) => [e.member.id, e]));

/** The members waiting for a call: the number on the Follow-ups tab, the dashboard and the morning push. */
export async function countOpenFollowups(db: D1Database, gym: GymRow, today: IsoDate, roster?: readonly RosterEntry[]): Promise<number> {
  const [rows, entries] = await Promise.all([loadFollowupRows(db, gym.id, today, false), roster ?? loadRoster(db, gym, today)]);
  return collapseOpen(rows, rosterByMember(entries)).length;
}
