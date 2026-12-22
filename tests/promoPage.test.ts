import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { TIERS, TIER_FEATURES, TIER_SPECS, tierAllows } from "../shared/tiers.ts";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from "../web/src/lib/publicLinks.ts";

/** The sales page is a static file with its own copy of the plans, so this keeps it in step with shared/tiers.ts. */
const PAGE_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "web", "public", "gym-membership-management-software");
const html = readFileSync(join(PAGE_DIR, "index.html"), "utf8");
const YEARLY_MONTHS_PAID = 10;
const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

function planCard(tier: string): string {
  const match = html.match(new RegExp(`<article class="plan[^"]*"[^>]*data-tier="${tier}">([\\s\\S]*?)</article>`));
  if (!match) throw new Error(`no plan card for ${tier}`);
  return match[1];
}

describe("sales page", () => {
  it("shows every tier with the same price, yearly price, member and staff limit as the app", () => {
    for (const tier of TIERS) {
      const spec = TIER_SPECS[tier];
      const card = planCard(tier);
      expect(card).toContain(spec.label);
      expect(card).toContain(`<strong>${rupees(spec.priceRupeesPerMonth)}</strong>`);
      expect(card).toContain(`${rupees(spec.priceRupeesPerMonth * YEARLY_MONTHS_PAID)} a year`);
      expect(card).toContain(`Up to ${spec.memberLimit} members`);
      expect(card).toContain(spec.staffLimit === null ? "Unlimited staff" : spec.staffLimit === 0 ? "Owner only" : `${spec.staffLimit} staff`);
    }
  });

  it("marks exactly the features a tier lacks as not included", () => {
    const featureText = { checkin: "Check-in", reports: "Reports &amp; CSV", auditLog: "Audit log", monthlyBackup: "Monthly backup", website: "Gym website", websiteEdit: "Website editing", billPhotos: "Bill photos" } as const;
    for (const tier of TIERS) {
      const card = planCard(tier);
      for (const feature of TIER_FEATURES) {
        const row = card.split("</li>").find((r) => r.includes(featureText[feature]));
        expect(row, `${tier} lists ${feature}`).toBeDefined();
        expect(row!.includes('class="off"'), `${tier} ${feature}`).toBe(!tierAllows(tier, feature));
      }
    }
  });

  it("only uses images and fonts that exist", () => {
    const refs = [...html.matchAll(/(?:src|href)="(\/gym-membership-management-software\/[^"]+)"/g)].map((m) => m[1]);
    expect(refs.length).toBeGreaterThan(5);
    for (const ref of refs) {
      if (ref.endsWith("/")) continue;
      expect(existsSync(join(PAGE_DIR, ref.replace("/gym-membership-management-software/", ""))), ref).toBe(true);
    }
    expect(existsSync(join(PAGE_DIR, "img", "og.jpg"))).toBe(true);
  });

  it("has no dead button: the contact buttons start hidden and an email address is needed to show them", () => {
    const contactTags = [...html.matchAll(/<a [^>]*data-contact[^>]*>/g)].map((m) => m[0]);
    expect(contactTags.length).toBeGreaterThan(3);
    for (const tag of contactTags) {
      expect(tag.includes("hidden") || tag.includes('href="#plans"'), tag).toBe(true);
    }
    expect(html).toMatch(/var CONTACT_EMAIL = "[^"]*";/);
  });

  it("is contacted by email only, so no phone number is on the page", () => {
    expect(html).not.toMatch(/wa\.me|tel:/);
    expect(html).not.toMatch(/\b91\d{10}\b/);
  });

  it("links to the same Instagram as the app", () => {
    expect(html).toContain(`href="${INSTAGRAM_URL}"`);
    expect(html).toContain(INSTAGRAM_HANDLE);
  });

  it("keeps the header out of the way and puts contact in one floating button", () => {
    expect(html).not.toMatch(/position:\s*sticky/);
    expect(html).not.toContain("Talk to us");
    const fab = html.match(/<a class="chatfab"[^>]*>/);
    expect(fab, "a floating contact button").not.toBeNull();
    expect(fab![0]).toContain("hidden");
    expect(fab![0]).toContain("aria-label");
  });

  it("uses no emoji", () => {
    expect(html).not.toMatch(/\p{Extended_Pictographic}/u);
  });

  it("never names a market, and is written in English", () => {
    expect(html).not.toMatch(/indian/i);
    expect(html).not.toMatch(/\b(aur|hai|karo|nahi|mein|baat)\b/i);
  });
});
