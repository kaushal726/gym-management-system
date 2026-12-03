/* A gym's public website (/gym/:slug). The layout is fixed; the owner fills in the words of every section and picks a
 * picture for the sections that have one, either one of GymDesk's default photos or one they uploaded. Both the Worker
 * (to clean what is saved) and the app (to fill the editor and draw the page) use normalizeSite, so they can never disagree. */

/** GymDesk's own photos, served from public/gyms/default as <key>-wide-<px>.webp and <key>-tall-<px>.webp. */
export const DEFAULT_PHOTO_KEYS = ["treadmills", "wood", "gym-dark", "dumbbells", "barbell", "deadlift"] as const;
export type DefaultPhotoKey = (typeof DEFAULT_PHOTO_KEYS)[number];

/** A picture: "d:<key>" is a default photo, "p:<id>" a photo the gym uploaded. */
export type SiteImage = `d:${DefaultPhotoKey}` | `p:${string}`;

export const SITE_LIMITS = {
  title: 60,
  subtitle: 160,
  cta: 24,
  heading: 60,
  text: 700,
  statValue: 12,
  statLabel: 28,
  stats: 3,
  facility: 32,
  facilities: 12,
  personName: 40,
  personRole: 40,
  trainers: 8,
  gallery: 8,
  hoursDays: 24,
  hoursTime: 32,
  hours: 4,
  mapUrl: 300,
  /** Photos one gym may keep in storage (every section together). */
  photos: 24,
  /** Longest side of an uploaded photo, in pixels; the phone shrinks bigger ones before upload. */
  photoMaxSide: 1600,
  /** Largest upload, after the phone has shrunk it: 100 KB, so a page full of photos still loads fast on mobile data. */
  photoBytes: 100 * 1024,
} as const;

export interface SiteStat {
  value: string;
  label: string;
}
export interface SitePerson {
  name: string;
  role: string;
  image: SiteImage | null;
}
export interface SiteHours {
  days: string;
  time: string;
}

export interface GymSite {
  hero: { title: string; subtitle: string; cta: string; image: SiteImage };
  about: { heading: string; text: string; image: SiteImage; stats: SiteStat[] };
  facilities: { heading: string; text: string; items: string[]; image: SiteImage };
  plans: { heading: string; text: string; show: boolean };
  trainers: { heading: string; text: string; people: SitePerson[] };
  gallery: { heading: string; images: SiteImage[] };
  visit: { heading: string; hours: SiteHours[]; mapUrl: string };
  cta: { heading: string; text: string; image: SiteImage };
}

export type SiteSectionKey = keyof GymSite;

/** What a gym's site says before the owner changes anything: good enough to share on day one. */
export function defaultSite(gymName: string): GymSite {
  return {
    hero: { title: gymName, subtitle: "Train hard, stay consistent and get stronger every week, with coaches who know your name.", cta: "Join now", image: "d:gym-dark" },
    about: {
      heading: "More than a gym",
      text: "We are a neighbourhood gym built for real people. Whether you are lifting for the first time or chasing a new personal best, you will find the equipment, the space and the people to keep you going.",
      image: "d:wood",
      stats: [
        { value: "6 AM", label: "Opens every day" },
        { value: "1-on-1", label: "Help on the floor" },
        { value: "All", label: "Fitness levels welcome" },
      ],
    },
    facilities: {
      heading: "Everything you need",
      text: "Modern equipment and a clean, well-kept floor.",
      items: ["Strength training", "Cardio zone", "Free weights", "Personal training", "Changing rooms", "Drinking water"],
      image: "d:dumbbells",
    },
    plans: { heading: "Membership plans", text: "Simple prices, no hidden charges. Pay at the desk by cash or UPI.", show: true },
    trainers: { heading: "Meet the coaches", text: "Certified trainers who will set your plan and check your form.", people: [] },
    gallery: { heading: "Inside the gym", images: ["d:treadmills", "d:barbell", "d:deadlift", "d:dumbbells"] },
    visit: {
      heading: "Visit us",
      hours: [
        { days: "Monday to Saturday", time: "5:30 AM - 10:00 PM" },
        { days: "Sunday", time: "7:00 AM - 12:00 PM" },
      ],
      mapUrl: "",
    },
    cta: { heading: "Your first step starts here", text: "Walk in for a tour or join online in a minute.", image: "d:barbell" },
  };
}

type Raw = Record<string, unknown>;

const asObject = (v: unknown): Raw => (v && typeof v === "object" && !Array.isArray(v) ? (v as Raw) : {});
const asArray = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** Trimmed text, cut to `max`, with control characters removed. Falls back when it is missing (not when it is empty). */
function str(v: unknown, max: number, fallback: string): string {
  if (typeof v !== "string") return fallback;
  return v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").trim().slice(0, max);
}

/** Text that may not be left empty: an empty value goes back to the default. */
function required(v: unknown, max: number, fallback: string): string {
  return str(v, max, fallback) || fallback;
}

/** A picture this gym may use: a known default photo, or one of its own uploaded photos. */
export function isSiteImage(v: unknown, photoIds: ReadonlySet<string>): v is SiteImage {
  if (typeof v !== "string") return false;
  if (v.startsWith("d:")) return (DEFAULT_PHOTO_KEYS as readonly string[]).includes(v.slice(2));
  return v.startsWith("p:") && photoIds.has(v.slice(2));
}

function image(v: unknown, photoIds: ReadonlySet<string>, fallback: SiteImage): SiteImage {
  return isSiteImage(v, photoIds) ? v : fallback;
}

/** google.com, google.co.in, google.com.au, google.de and their maps. subdomain; never google.com.<anything else>. */
const GOOGLE_HOST = /^(maps\.)?google\.(com|co\.[a-z]{2}|com\.[a-z]{2}|[a-z]{2})$/;

/** Only a Google Maps link (or a short maps.app link) is kept, so the button can never send people somewhere else. */
export function cleanMapUrl(v: unknown): string {
  const url = str(v, SITE_LIMITS.mapUrl, "");
  if (!url) return "";
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    const ok = u.protocol === "https:" && (host === "maps.app.goo.gl" || host === "goo.gl" || GOOGLE_HOST.test(host));
    return ok ? u.toString() : "";
  } catch {
    return "";
  }
}

/**
 * Any stored or sent value, made into a whole, valid site: unknown fields dropped, text cut to its limit, lists capped,
 * and pictures that are not this gym's (or were deleted) put back to the default.
 */
export function normalizeSite(raw: unknown, gymName: string, photoIds: ReadonlySet<string>): GymSite {
  const d = defaultSite(gymName);
  const r = asObject(raw);
  const L = SITE_LIMITS;

  const hero = asObject(r.hero);
  const about = asObject(r.about);
  const facilities = asObject(r.facilities);
  const plans = asObject(r.plans);
  const trainers = asObject(r.trainers);
  const gallery = asObject(r.gallery);
  const visit = asObject(r.visit);
  const cta = asObject(r.cta);

  const stats = "stats" in about ? asArray(about.stats) : d.about.stats;
  const items = "items" in facilities ? asArray(facilities.items) : d.facilities.items;
  const people = "people" in trainers ? asArray(trainers.people) : d.trainers.people;
  const pictures = "images" in gallery ? asArray(gallery.images) : d.gallery.images;
  const hours = "hours" in visit ? asArray(visit.hours) : d.visit.hours;

  return {
    hero: {
      title: required(hero.title, L.title, d.hero.title),
      subtitle: str(hero.subtitle, L.subtitle, d.hero.subtitle),
      cta: required(hero.cta, L.cta, d.hero.cta),
      image: image(hero.image, photoIds, d.hero.image),
    },
    about: {
      heading: required(about.heading, L.heading, d.about.heading),
      text: str(about.text, L.text, d.about.text),
      image: image(about.image, photoIds, d.about.image),
      stats: stats
        .map(asObject)
        .map((s) => ({ value: str(s.value, L.statValue, ""), label: str(s.label, L.statLabel, "") }))
        .filter((s) => s.value && s.label)
        .slice(0, L.stats),
    },
    facilities: {
      heading: required(facilities.heading, L.heading, d.facilities.heading),
      text: str(facilities.text, L.text, d.facilities.text),
      items: [...new Set(items.map((i) => str(i, L.facility, "")).filter(Boolean))].slice(0, L.facilities),
      image: image(facilities.image, photoIds, d.facilities.image),
    },
    plans: {
      heading: required(plans.heading, L.heading, d.plans.heading),
      text: str(plans.text, L.text, d.plans.text),
      show: typeof plans.show === "boolean" ? plans.show : d.plans.show,
    },
    trainers: {
      heading: required(trainers.heading, L.heading, d.trainers.heading),
      text: str(trainers.text, L.text, d.trainers.text),
      people: people
        .map(asObject)
        .map((p) => ({ name: str(p.name, L.personName, ""), role: str(p.role, L.personRole, ""), image: isSiteImage(p.image, photoIds) ? p.image : null }))
        .filter((p) => p.name)
        .slice(0, L.trainers),
    },
    gallery: {
      heading: required(gallery.heading, L.heading, d.gallery.heading),
      images: pictures.filter((i): i is SiteImage => isSiteImage(i, photoIds)).slice(0, L.gallery),
    },
    visit: {
      heading: required(visit.heading, L.heading, d.visit.heading),
      hours: hours
        .map(asObject)
        .map((h) => ({ days: str(h.days, L.hoursDays, ""), time: str(h.time, L.hoursTime, "") }))
        .filter((h) => h.days && h.time)
        .slice(0, L.hours),
      mapUrl: cleanMapUrl(visit.mapUrl),
    },
    cta: {
      heading: required(cta.heading, L.heading, d.cta.heading),
      text: str(cta.text, L.text, d.cta.text),
      image: image(cta.image, photoIds, d.cta.image),
    },
  };
}

/** Every uploaded photo a site uses, so a photo still in use is not offered for deletion without a warning. */
export function photosInUse(site: GymSite): Set<string> {
  const all: (SiteImage | null)[] = [site.hero.image, site.about.image, site.facilities.image, site.cta.image, ...site.gallery.images, ...site.trainers.people.map((p) => p.image)];
  return new Set(all.filter((i): i is `p:${string}` => i != null && i.startsWith("p:")).map((i) => i.slice(2)));
}

/** Where an uploaded photo is served. Photo ids are never reused, so the address can be cached for good. */
export function photoUrl(gymId: string, photoId: string): string {
  return `/api/img/${gymId}/${photoId}`;
}
