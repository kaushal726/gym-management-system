import { describe, expect, it } from "vitest";
import { DEFAULT_PHOTO_KEYS, SITE_LIMITS, cleanMapUrl, defaultSite, isSiteImage, normalizeSite, photoUrl, photosInUse, type GymSite } from "../shared/site.ts";

const NAME = "Iron Paradise";
const MINE = new Set(["01M8X7R8XXG183BZYD872J567J"]);

describe("gym website content", () => {
  it("gives a whole default site for nothing, garbage or a broken document", () => {
    for (const raw of [null, undefined, 42, "x", [], { hero: "nope", about: [1, 2] }]) {
      expect(normalizeSite(raw, NAME, MINE)).toEqual(defaultSite(NAME));
    }
  });

  it("keeps a valid site exactly as it is", () => {
    const site: GymSite = {
      ...defaultSite(NAME),
      hero: { title: "Iron", subtitle: "Lift", cta: "Join", image: "p:01M8X7R8XXG183BZYD872J567J" },
      trainers: { heading: "Coaches", text: "", people: [{ name: "Ravi", role: "Strength", image: "d:wood" }] },
      visit: { heading: "Visit", hours: [{ days: "Daily", time: "6 AM - 10 PM" }], mapUrl: "https://maps.app.goo.gl/abc123" },
    };
    expect(normalizeSite(site, NAME, MINE)).toEqual(site);
    expect(normalizeSite(JSON.parse(JSON.stringify(site)), NAME, MINE)).toEqual(site);
  });

  it("cuts every text to its limit and every list to its size", () => {
    const long = "x".repeat(5000);
    const site = normalizeSite(
      {
        hero: { title: long, subtitle: long, cta: long },
        about: { text: long, stats: Array.from({ length: 10 }, () => ({ value: long, label: long })) },
        facilities: { items: Array.from({ length: 40 }, (_, i) => `Item ${i} ${long}`) },
        trainers: { people: Array.from({ length: 30 }, () => ({ name: long, role: long })) },
        gallery: { images: Array.from({ length: 30 }, () => "d:wood") },
        visit: { hours: Array.from({ length: 10 }, () => ({ days: long, time: long })) },
      },
      NAME,
      MINE,
    );
    expect(site.hero.title).toHaveLength(SITE_LIMITS.title);
    expect(site.hero.subtitle).toHaveLength(SITE_LIMITS.subtitle);
    expect(site.hero.cta).toHaveLength(SITE_LIMITS.cta);
    expect(site.about.text).toHaveLength(SITE_LIMITS.text);
    expect(site.about.stats).toHaveLength(SITE_LIMITS.stats);
    expect(site.about.stats[0].value).toHaveLength(SITE_LIMITS.statValue);
    expect(site.facilities.items.length).toBeLessThanOrEqual(SITE_LIMITS.facilities);
    expect(site.trainers.people).toHaveLength(SITE_LIMITS.trainers);
    expect(site.gallery.images).toHaveLength(SITE_LIMITS.gallery);
    expect(site.visit.hours).toHaveLength(SITE_LIMITS.hours);
  });

  it("puts required words back when they are emptied, but lets optional ones be empty", () => {
    const site = normalizeSite({ hero: { title: "   ", subtitle: "", cta: "" }, about: { heading: "", text: "" } }, NAME, MINE);
    expect(site.hero.title).toBe(NAME);
    expect(site.hero.cta).toBe(defaultSite(NAME).hero.cta);
    expect(site.about.heading).toBe(defaultSite(NAME).about.heading);
    expect(site.hero.subtitle).toBe("");
    expect(site.about.text).toBe("");
  });

  it("drops half-filled rows and repeated facilities", () => {
    const site = normalizeSite(
      { about: { stats: [{ value: "500+", label: "" }, { value: "", label: "x" }, { value: "6 AM", label: "Opens" }] }, facilities: { items: ["Cardio", "Cardio", " ", "Yoga"] }, trainers: { people: [{ name: "", role: "Coach" }] } },
      NAME,
      MINE,
    );
    expect(site.about.stats).toEqual([{ value: "6 AM", label: "Opens" }]);
    expect(site.facilities.items).toEqual(["Cardio", "Yoga"]);
    expect(site.trainers.people).toEqual([]);
  });

  it("only allows GymDesk photos and this gym's own uploads", () => {
    for (const key of DEFAULT_PHOTO_KEYS) expect(isSiteImage(`d:${key}`, MINE)).toBe(true);
    expect(isSiteImage("p:01M8X7R8XXG183BZYD872J567J", MINE)).toBe(true);
    for (const bad of ["d:cat", "p:SOMEONEELSE", "https://evil.example/x.jpg", "", null, 7]) expect(isSiteImage(bad, MINE)).toBe(false);
    const site = normalizeSite({ hero: { image: "p:SOMEONEELSE" }, gallery: { images: ["p:SOMEONEELSE", "d:wood", "javascript:x"] } }, NAME, MINE);
    expect(site.hero.image).toBe(defaultSite(NAME).hero.image);
    expect(site.gallery.images).toEqual(["d:wood"]);
  });

  it("forgets a deleted photo everywhere it was used", () => {
    const photo = "p:01M8X7R8XXG183BZYD872J567J" as const;
    const site: GymSite = { ...defaultSite(NAME), hero: { ...defaultSite(NAME).hero, image: photo }, gallery: { heading: "G", images: [photo, "d:wood"] } };
    expect(photosInUse(site)).toEqual(new Set(["01M8X7R8XXG183BZYD872J567J"]));
    const after = normalizeSite(site, NAME, new Set());
    expect(photosInUse(after).size).toBe(0);
    expect(after.gallery.images).toEqual(["d:wood"]);
  });

  it("keeps only Google Maps links for directions", () => {
    for (const ok of ["https://maps.app.goo.gl/abc", "https://www.google.com/maps/place/Gym", "https://maps.google.co.in/?q=gym", "https://goo.gl/maps/xyz"]) expect(cleanMapUrl(ok)).not.toBe("");
    for (const bad of ["javascript:alert(1)", "http://maps.app.goo.gl/abc", "https://evil.com/maps", "https://google.com.evil.io/maps", "not a url", ""]) expect(cleanMapUrl(bad)).toBe("");
  });

  it("serves uploaded photos from the API under the gym's id", () => {
    expect(photoUrl("G1", "P1")).toBe("/api/img/G1/P1");
  });
});
