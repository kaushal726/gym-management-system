/* What a signed-in person sees: the next notice meant for them, and tapping OK on it so it never shows again. */
import { Hono } from "hono";
import type { Announcement } from "../../../shared/announcements.ts";
import type { AppEnv } from "../env.ts";
import { currentUser, requireUser } from "../auth/guards.ts";
import { audiencesOf, nextAnnouncement } from "../lib/announcements.ts";
import { ID_PATTERN } from "../lib/imageBytes.ts";
import { nowIso } from "../lib/ids.ts";
import { notFound } from "../lib/http.ts";

export const announcementRoutes = new Hono<AppEnv>();
announcementRoutes.use("*", requireUser);

announcementRoutes.get("/next", async (c) => {
  const user = currentUser(c);
  return c.json<{ announcement: Announcement | null }>({ announcement: await nextAnnouncement(c.env, user.id, await audiencesOf(c.env, user)) });
});

announcementRoutes.post("/:id/seen", async (c) => {
  const user = currentUser(c);
  const id = c.req.param("id");
  if (!ID_PATTERN.test(id)) throw notFound();
  const exists = await c.env.DB.prepare("SELECT 1 FROM announcements WHERE id = ?1").bind(id).first();
  if (!exists) throw notFound();
  await c.env.DB.prepare("INSERT OR IGNORE INTO announcement_seen (announcement_id, user_id, seen_at) VALUES (?1, ?2, ?3)").bind(id, user.id, nowIso()).run();
  return c.json({ ok: true });
});
