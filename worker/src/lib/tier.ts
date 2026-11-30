/* Enforces what the gym's GymDesk tier allows (see shared/tiers.ts). Done on the server, so hiding a button in the app is never the only guard. */
import type { MiddlewareHandler } from "hono";
import { TIER_SPECS, planInfoOf, tierAllows, type PlanInfo, type TierFeature } from "../../../shared/tiers.ts";
import { currentStaff } from "../auth/guards.ts";
import type { AppEnv } from "../env.ts";
import { tierOf, type GymRow } from "../db/rows.ts";
import { ApiError, MESSAGES } from "./http.ts";

export const FEATURE_LOCKED_CODE = "FEATURE_LOCKED";
export const PLAN_LIMIT_CODE = "PLAN_LIMIT";

/** Which members count toward the limit: joined or waiting at the desk. Archived, rejected, lead and deleted ones do not. One definition, used by the limit check and by the platform list. */
export const COUNTED_MEMBER_CONDITION = "status IN ('PENDING', 'JOINED') AND archived_at IS NULL AND anonymised_at IS NULL";

export async function countMembers(db: D1Database, gymId: string): Promise<number> {
  const row = await db
    .prepare(`SELECT COUNT(*) AS n FROM members WHERE gym_id = ?1 AND ${COUNTED_MEMBER_CONDITION}`)
    .bind(gymId)
    .first<{ n: number }>();
  return row?.n ?? 0;
}

/** Staff accounts besides the owner. */
export async function countStaff(db: D1Database, gymId: string): Promise<number> {
  const row = await db.prepare("SELECT COUNT(*) AS n FROM gym_staff WHERE gym_id = ?1 AND active = 1 AND role <> 'OWNER'").bind(gymId).first<{ n: number }>();
  return row?.n ?? 0;
}

export async function planInfoFor(db: D1Database, gym: GymRow): Promise<PlanInfo> {
  const [members, staff] = await Promise.all([countMembers(db, gym.id), countStaff(db, gym.id)]);
  return planInfoOf(tierOf(gym), { members, staff });
}

export function assertFeature(gym: GymRow, feature: TierFeature): void {
  if (!tierAllows(tierOf(gym), feature)) throw new ApiError(403, MESSAGES.featureLocked, undefined, FEATURE_LOCKED_CODE);
}

/** Route guard: the caller's gym must have the feature. Place it after requireStaff. */
export function requireFeature(feature: TierFeature): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    assertFeature(currentStaff(c).gym, feature);
    await next();
  };
}

/** Throws when adding one more member would pass the gym's limit. `message` is what the caller's screen should say. */
export async function assertRoomForMember(db: D1Database, gym: GymRow, message: string = MESSAGES.memberLimit): Promise<void> {
  if ((await countMembers(db, gym.id)) >= TIER_SPECS[tierOf(gym)].memberLimit) throw new ApiError(403, message, undefined, PLAN_LIMIT_CODE);
}

export async function assertRoomForStaff(db: D1Database, gym: GymRow): Promise<void> {
  const limit = TIER_SPECS[tierOf(gym)].staffLimit;
  if (limit != null && (await countStaff(db, gym.id)) >= limit) throw new ApiError(403, MESSAGES.staffLimit, undefined, PLAN_LIMIT_CODE);
}
