/* Who belongs to each announcement group, and which notice a person should see next. */
import {
  ANNOUNCEMENT_ARTS,
  ANNOUNCEMENT_LIMITS,
  TEMPLATE_FIELDS,
  type Announcement,
  type AnnouncementAudience,
  type AnnouncementDesign,
  type AnnouncementTemplate,
} from "../../../shared/announcements.ts";
import { addDays } from "../../../shared/dates.ts";
import { emailList, isPlatformViewer } from "../auth/guards.ts";
import type { Env } from "../env.ts";
import { badInput } from "./http.ts";
import { asBody, nested, oneOf, optionalText, text, type Body } from "./validate.ts";

/** The user ids in a group: every active gym owner, or the CTO (the platform viewers). */
export async function audienceUserIds(env: Env, audience: AnnouncementAudience): Promise<string[]> {
  if (audience === "OWNERS") {
    const { results } = await env.DB.prepare("SELECT DISTINCT user_id AS id FROM gym_staff WHERE role = 'OWNER' AND active = 1 AND user_id IS NOT NULL").all<{ id: string }>();
    return results.map((r) => r.id);
  }
  const emails = emailList(env.PLATFORM_VIEWER_EMAILS);
  if (emails.length === 0) return [];
  const marks = emails.map((_, i) => `?${i + 1}`).join(", ");
  const { results } = await env.DB.prepare(`SELECT id FROM users WHERE lower(email) IN (${marks})`).bind(...emails).all<{ id: string }>();
  return results.map((r) => r.id);
}

/** The groups this person is in. Someone can be in both (an owner who is also the CTO). */
export async function audiencesOf(env: Env, user: { id: string; email: string }): Promise<AnnouncementAudience[]> {
  const groups: AnnouncementAudience[] = [];
  const owner = await env.DB.prepare("SELECT 1 FROM gym_staff WHERE user_id = ?1 AND role = 'OWNER' AND active = 1 LIMIT 1").bind(user.id).first();
  if (owner) groups.push("OWNERS");
  if (isPlatformViewer(env, user.email)) groups.push("CTO");
  return groups;
}

/** The newest recent notice for these groups that the person has not tapped OK on, or null. */
export async function nextAnnouncement(env: Env, userId: string, audiences: readonly AnnouncementAudience[]): Promise<Announcement | null> {
  if (audiences.length === 0) return null;
  const marks = audiences.map((_, i) => `?${i + 3}`).join(", ");
  const since = addDays(new Date().toISOString().slice(0, 10), -ANNOUNCEMENT_LIMITS.freshDays);
  const row = await env.DB.prepare(
    `SELECT a.id, a.title, a.body, a.template, a.extra FROM announcements a
     WHERE a.audience IN (${marks}) AND a.created_at >= ?1
       AND NOT EXISTS (SELECT 1 FROM announcement_seen s WHERE s.announcement_id = a.id AND s.user_id = ?2)
     ORDER BY a.created_at DESC LIMIT 1`,
  )
    .bind(since, userId, ...audiences)
    .first<{ id: string; title: string; body: string; template: AnnouncementTemplate; extra: string | null }>();
  if (!row) return null;
  return { id: row.id, title: row.title, body: row.body, template: row.template, design: row.extra ? (JSON.parse(row.extra) as AnnouncementDesign) : null };
}

/** A short list of texts (the strip phrases, the steps). Blank entries are dropped. */
function textList(value: unknown, field: string, maxItems: number, maxLength: number): string[] {
  if (value == null) return [];
  if (!Array.isArray(value) || value.length > maxItems) throw badInput(field);
  return value
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter((item) => item !== "")
    .map((item) => {
      if (item.length > maxLength) throw badInput(field);
      return item;
    });
}

/** Reads and checks the poster parts for a template. A simple message has none; a part the template does not have is dropped. */
export function readDesign(body: Body, template: AnnouncementTemplate): AnnouncementDesign | null {
  const fields = TEMPLATE_FIELDS[template];
  if (!fields.designed) return null;
  const design = nested(body, "design");
  if (!design) throw badInput("design");
  const headline = asBody(design.headline);
  const part = { max: ANNOUNCEMENT_LIMITS.headlinePart };
  return {
    headline: { top: optionalText(headline, "top", part) ?? "", highlight: text(headline, "highlight", part), bottom: optionalText(headline, "bottom", part) ?? "" },
    sticker: fields.sticker ? (optionalText(design, "sticker", { max: ANNOUNCEMENT_LIMITS.sticker }) ?? "") : "",
    art: oneOf(design, "art", ANNOUNCEMENT_ARTS),
    strip: fields.strip ? textList(design.strip, "strip", ANNOUNCEMENT_LIMITS.stripItems, ANNOUNCEMENT_LIMITS.stripItem) : [],
    steps: fields.steps ? textList(design.steps, "steps", ANNOUNCEMENT_LIMITS.steps, ANNOUNCEMENT_LIMITS.step) : [],
  };
}
