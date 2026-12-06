/* The evening push for the people who work through the follow-up list (the morning one is part of the daily job):
 * members still waiting for a call and plans ending this week. Once a gym day, keyed in reminders_sent so the
 * hourly runs after the first never repeat it. */
import { EVENING_NUDGE_HOUR, EVENING_NUDGE_LAST_HOUR } from "../../../shared/constants.ts";
import { hourIn, todayIn, type IsoDate } from "../../../shared/dates.ts";
import { followupNudge } from "../../../shared/followupNudge.ts";
import { matchesFilter } from "../../../shared/filters.ts";
import { gymAccess, gymIsOpen } from "../../../shared/saas.ts";
import type { Env } from "../env.ts";
import { countOpenFollowups } from "../db/followups.ts";
import { loadRoster, toListItem } from "../db/queries.ts";
import type { GymRow } from "../db/rows.ts";
import { newId, nowIso } from "../lib/ids.ts";
import { followupStaffIds } from "../push/notify.ts";

const EVENING_NUDGE = "FOLLOWUP_EVENING";

export interface NudgeResult {
  gymId: string;
  waiting: number;
  expiring: number;
  queued: number;
  skipped: boolean;
}

async function nudgeGym(env: Env, gym: GymRow, today: IsoDate): Promise<NudgeResult> {
  const db = env.DB;
  const key = `nudge:${gym.id}`;
  const skipped: NudgeResult = { gymId: gym.id, waiting: 0, expiring: 0, queued: 0, skipped: true };
  if (!gymIsOpen(gymAccess({ status: gym.status, validTill: gym.valid_till }, today))) return skipped;
  if (await db.prepare("SELECT 1 FROM reminders_sent WHERE subscription_id = ?1 AND type = ?2 AND for_date = ?3").bind(key, EVENING_NUDGE, today).first()) return skipped;

  const roster = await loadRoster(db, gym, today);
  const expiring = roster.map((e) => toListItem(e, today)).filter((i) => matchesFilter(i, "expiring")).length;
  const waiting = await countOpenFollowups(db, gym, today, roster);
  const nudge = followupNudge({ waiting, expiring });
  const staff = nudge ? await followupStaffIds(db, gym.id) : [];

  const writes = [db.prepare("INSERT OR IGNORE INTO reminders_sent (gym_id, subscription_id, type, for_date, sent_at) VALUES (?1, ?2, ?3, ?4, ?5)").bind(gym.id, key, EVENING_NUDGE, today, nowIso())];
  if (nudge) {
    for (const staffId of staff) {
      writes.push(
        db
          .prepare("INSERT INTO push_queue (id, gym_id, user_id, title, body, url, tag, followup_id, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, NULL, ?8)")
          .bind(newId(), gym.id, staffId, nudge.title, nudge.body, `/admin/${gym.id}/${nudge.page}`, `followups-${today}-evening`, nowIso()),
      );
    }
  }
  await db.batch(writes);
  return { gymId: gym.id, waiting, expiring, queued: staff.length, skipped: false };
}

/** Runs the evening push for every gym whose local time is in the evening window (or for all, when a date is forced in development). */
export async function runEveningNudges(env: Env, now: Date, forcedDate?: IsoDate): Promise<NudgeResult[]> {
  const { results: gyms } = await env.DB.prepare("SELECT * FROM gyms WHERE status != 'ARCHIVED'").all<GymRow>();
  const results: NudgeResult[] = [];
  for (const gym of gyms) {
    const hour = hourIn(gym.timezone, now);
    if (!forcedDate && (hour < EVENING_NUDGE_HOUR || hour > EVENING_NUDGE_LAST_HOUR)) continue;
    results.push(await nudgeGym(env, gym, forcedDate ?? todayIn(gym.timezone, now)));
  }
  return results;
}
