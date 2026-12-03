/* The gym's public website: what the page reads (no sign-in), the uploaded photos it shows (from R2), and the owner's
 * editor (save the words, add and remove photos). The words are always cleaned by shared/site.ts before they are stored. */
import { Hono } from "hono";
import type { GymSiteEditor, GymSitePage, SitePhoto, SitePlan } from "../../../shared/api.ts";
import { SITE_LIMITS, normalizeSite, photoUrl, type GymSite } from "../../../shared/site.ts";
import type { AppEnv } from "../env.ts";
import { currentStaff, currentUser, ownerOnly } from "../auth/guards.ts";
import { auditStatement } from "../lib/audit.ts";
import { ApiError, badInput, notFound } from "../lib/http.ts";
import { newId, nowIso } from "../lib/ids.ts";
import { asBody, bool } from "../lib/validate.ts";
import { getGymBySlug } from "../db/queries.ts";
import { tierOf, toPublicGym, type GymRow } from "../db/rows.ts";
import { requireFeature } from "../lib/tier.ts";
import { tierAllows } from "../../../shared/tiers.ts";

/** Ids are uppercase base-32 (lib/ids.ts); anything else in an image address is not ours. */
const ID_PATTERN = /^[0-9A-Z]{10,40}$/;
/** An uploaded photo never changes under the same id, so browsers and the CDN may keep it for a year. */
const PHOTO_CACHE = "public, max-age=31536000, immutable";

/**
 * Where a photo lives in the bucket: one folder per gym, then one per use, so the bucket stays tidy and a gym's files can be
 * found (or removed) together. Photo ids grow with time, so a folder lists its photos in the order they were added.
 */
const r2KeyOf = (gymId: string, photoId: string, type: PhotoType) => `gyms/${gymId}/website/${photoId}.${PHOTO_TYPES[type].ext}`;

/** The two formats a phone's compressed photo can arrive in: WebP, or JPEG from browsers that can't write WebP (Safari). */
const PHOTO_TYPES = {
  webp: { ext: "webp", contentType: "image/webp" },
  jpeg: { ext: "jpg", contentType: "image/jpeg" },
} as const;
type PhotoType = keyof typeof PHOTO_TYPES;

async function photoIdsOf(db: D1Database, gymId: string): Promise<string[]> {
  const { results } = await db.prepare("SELECT id FROM gym_photos WHERE gym_id = ?1 ORDER BY created_at").bind(gymId).all<{ id: string }>();
  return results.map((r) => r.id);
}

function parseStored(json: string | null): unknown {
  if (!json) return null;
  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
}

/** The gym's site as stored, cleaned against the photos it still has. */
function siteOf(gym: GymRow, photoIds: string[]): GymSite {
  return normalizeSite(parseStored(gym.site_json), gym.name, new Set(photoIds));
}

/* ---------- Public: the page itself, and its photos ---------- */

export const sitePublicRoutes = new Hono<AppEnv>();

/** What the page draws for a gym, from its stored site and its active plans. Shared by the public page and the owner's preview. */
async function pageOf(db: D1Database, gym: GymRow, photoIds: string[]): Promise<GymSitePage> {
  const site = siteOf(gym, photoIds);
  const plans = site.plans.show
    ? (
        await db
          .prepare("SELECT id, name, price_paise, duration_months, duration_days FROM plans WHERE gym_id = ?1 AND active = 1 ORDER BY price_paise")
          .bind(gym.id)
          .all<{ id: string; name: string; price_paise: number; duration_months: number | null; duration_days: number | null }>()
      ).results.map<SitePlan>((p) => ({ id: p.id, name: p.name, pricePaise: p.price_paise, durationMonths: p.duration_months, durationDays: p.duration_days }))
    : [];
  return {
    gym: { id: gym.id, slug: gym.slug, name: gym.name, phone: gym.phone, address: gym.address, open: toPublicGym(gym).open },
    site,
    plans,
  };
}

/** The public page exists only while the gym's plan includes it and the owner has published it. */
sitePublicRoutes.get("/gyms/:slug/site", async (c) => {
  const gym = await getGymBySlug(c.env.DB, c.req.param("slug"));
  if (!gym || !gym.site_published_at || !tierAllows(tierOf(gym), "website")) throw notFound();
  return c.json<GymSitePage>(await pageOf(c.env.DB, gym, await photoIdsOf(c.env.DB, gym.id)));
});

/** GET /img/:gymId/:photoId — one uploaded photo, straight from the private bucket, in whichever format it was saved. */
export async function servePhoto(bucket: R2Bucket, gymId: string, photoId: string): Promise<Response> {
  if (!ID_PATTERN.test(gymId) || !ID_PATTERN.test(photoId)) throw notFound();
  for (const type of Object.keys(PHOTO_TYPES) as PhotoType[]) {
    const object = await bucket.get(r2KeyOf(gymId, photoId, type));
    if (object) return new Response(object.body, { headers: { "Content-Type": PHOTO_TYPES[type].contentType, "Cache-Control": PHOTO_CACHE, ETag: object.httpEtag } });
  }
  throw notFound();
}

/* ---------- Owner: the editor ---------- */

export const siteAdminRoutes = new Hono<AppEnv>();

siteAdminRoutes.use("/site", requireFeature("website"));
siteAdminRoutes.use("/site/*", requireFeature("website"));

siteAdminRoutes.get("/site", async (c) => {
  const { gym } = currentStaff(c);
  const photoIds = await photoIdsOf(c.env.DB, gym.id);
  return c.json<GymSiteEditor>({
    site: siteOf(gym, photoIds),
    photos: photoIds.map((id) => ({ id, url: photoUrl(gym.id, id) })),
    publishedAt: gym.site_published_at,
    preview: await pageOf(c.env.DB, gym, photoIds),
  });
});

/** Puts the site online (or takes it down). Publishing a site never saved stores its defaults, so what went live is on record. */
siteAdminRoutes.post("/site/publish", ownerOnly, async (c) => {
  const { gym } = currentStaff(c);
  const user = currentUser(c);
  const publish = bool(asBody(await c.req.json()), "published");
  const publishedAt = publish ? (gym.site_published_at ?? nowIso()) : null;
  const siteJson = gym.site_json ?? (publish ? JSON.stringify(siteOf(gym, await photoIdsOf(c.env.DB, gym.id))) : null);
  await c.env.DB.batch([
    c.env.DB.prepare("UPDATE gyms SET site_published_at = ?1, site_json = ?2 WHERE id = ?3").bind(publishedAt, siteJson, gym.id),
    auditStatement(c.env.DB, { gymId: gym.id, actorId: user.id, action: publish ? "SITE_PUBLISH" : "SITE_UNPUBLISH", entity: "gym", entityId: gym.id, before: null, after: null }),
  ]);
  return c.json<{ publishedAt: string | null }>({ publishedAt });
});

siteAdminRoutes.patch("/site", ownerOnly, async (c) => {
  const { gym } = currentStaff(c);
  const user = currentUser(c);
  const body = asBody(await c.req.json());
  const photoIds = await photoIdsOf(c.env.DB, gym.id);
  const before = siteOf(gym, photoIds);
  const next = normalizeSite(body.site, gym.name, new Set(photoIds));
  await c.env.DB.batch([
    c.env.DB.prepare("UPDATE gyms SET site_json = ?1 WHERE id = ?2").bind(JSON.stringify(next), gym.id),
    auditStatement(c.env.DB, { gymId: gym.id, actorId: user.id, action: "SITE_EDIT", entity: "gym", entityId: gym.id, before: { sections: changedSections(before, next).join(", ") }, after: null }),
  ]);
  return c.json<{ site: GymSite }>({ site: next });
});

/** The sections whose content changed, for the audit log (the whole document would be too long to read there). */
function changedSections(before: GymSite, after: GymSite): string[] {
  return (Object.keys(after) as (keyof GymSite)[]).filter((k) => JSON.stringify(before[k]) !== JSON.stringify(after[k]));
}

/** What the bytes really are, by their first bytes (never by what the client says): WebP starts "RIFF....WEBP", JPEG FF D8 FF. */
function photoTypeOf(bytes: Uint8Array): PhotoType | null {
  const tag = (from: number) => String.fromCharCode(...bytes.subarray(from, from + 4));
  if (bytes.length > 12 && tag(0) === "RIFF" && tag(8) === "WEBP") return "webp";
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  return null;
}

function decodeBase64(data: unknown): Uint8Array {
  if (typeof data !== "string" || data.length === 0 || data.length > Math.ceil((SITE_LIMITS.photoBytes * 4) / 3) + 4) throw badInput("photo", "This photo is too large. Please pick a smaller one.");
  try {
    const binary = atob(data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    throw badInput("photo", "This photo could not be read. Please pick another one.");
  }
}

siteAdminRoutes.post("/site/photos", ownerOnly, async (c) => {
  const { gym } = currentStaff(c);
  const user = currentUser(c);
  const body = asBody(await c.req.json());
  const bytes = decodeBase64(body.data);
  const type = photoTypeOf(bytes);
  if (!type) throw badInput("photo", "This photo could not be read. Please pick another one.");
  if (bytes.length > SITE_LIMITS.photoBytes) throw badInput("photo", "This photo is too large. Please pick a smaller one.");

  const count = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM gym_photos WHERE gym_id = ?1").bind(gym.id).first<{ n: number }>();
  if ((count?.n ?? 0) >= SITE_LIMITS.photos) throw new ApiError(409, `You can keep up to ${SITE_LIMITS.photos} photos. Remove one to add another.`, "photo");

  const id = newId();
  const key = r2KeyOf(gym.id, id, type);
  await c.env.IMAGES.put(key, bytes, { httpMetadata: { contentType: PHOTO_TYPES[type].contentType, cacheControl: PHOTO_CACHE } });
  try {
    await c.env.DB.batch([
      c.env.DB.prepare("INSERT INTO gym_photos (id, gym_id, r2_key, bytes, created_by, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)").bind(id, gym.id, key, bytes.length, user.id, nowIso()),
      auditStatement(c.env.DB, { gymId: gym.id, actorId: user.id, action: "SITE_PHOTO_ADD", entity: "gym", entityId: gym.id, before: null, after: null }),
    ]);
  } catch (err) {
    // Nothing points at the file without its row, so it is removed again rather than left to fill the bucket.
    await c.env.IMAGES.delete(key);
    throw err;
  }
  return c.json<SitePhoto>({ id, url: photoUrl(gym.id, id) });
});

siteAdminRoutes.post("/site/photos/:photoId/remove", ownerOnly, async (c) => {
  const { gym } = currentStaff(c);
  const user = currentUser(c);
  const photoId = c.req.param("photoId");
  const row = await c.env.DB.prepare("SELECT r2_key FROM gym_photos WHERE id = ?1 AND gym_id = ?2").bind(photoId, gym.id).first<{ r2_key: string }>();
  if (!row) throw notFound();
  // Sections that showed this photo go back to their default picture in the same write.
  const remaining = (await photoIdsOf(c.env.DB, gym.id)).filter((id) => id !== photoId);
  const site = siteOf(gym, remaining);
  await c.env.DB.batch([
    c.env.DB.prepare("DELETE FROM gym_photos WHERE id = ?1 AND gym_id = ?2").bind(photoId, gym.id),
    c.env.DB.prepare("UPDATE gyms SET site_json = ?1 WHERE id = ?2").bind(gym.site_json == null ? null : JSON.stringify(site), gym.id),
    auditStatement(c.env.DB, { gymId: gym.id, actorId: user.id, action: "SITE_PHOTO_REMOVE", entity: "gym", entityId: gym.id, before: null, after: null }),
  ]);
  await c.env.IMAGES.delete(row.r2_key);
  return c.json<{ site: GymSite }>({ site });
});
