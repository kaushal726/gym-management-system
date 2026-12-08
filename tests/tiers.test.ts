import { describe, expect, it } from "vitest";
import { TIERS, TIER_FEATURES, TIER_SPECS, isTier, lowestTierWith, planInfoOf, tierAllows } from "../shared/tiers.ts";

describe("tiers", () => {
  it("each tier up allows at least as much as the one below it", () => {
    for (let i = 1; i < TIERS.length; i++) {
      const lower = TIER_SPECS[TIERS[i - 1]];
      const higher = TIER_SPECS[TIERS[i]];
      expect(higher.memberLimit).toBeGreaterThan(lower.memberLimit);
      expect(higher.priceRupeesPerMonth).toBeGreaterThan(lower.priceRupeesPerMonth);
      expect(higher.staffLimit === null || (lower.staffLimit !== null && higher.staffLimit > lower.staffLimit)).toBe(true);
      for (const feature of TIER_FEATURES) {
        if (lower.features[feature]) expect(higher.features[feature]).toBe(true);
      }
    }
  });

  it("every feature is in at least one tier, and the top tier has all of them", () => {
    for (const feature of TIER_FEATURES) {
      expect(TIERS.some((t) => tierAllows(t, feature))).toBe(true);
      expect(tierAllows(TIERS[TIERS.length - 1], feature)).toBe(true);
    }
  });

  it("names the cheapest tier that has a feature", () => {
    for (const feature of TIER_FEATURES) {
      const found = lowestTierWith(feature);
      expect(tierAllows(found, feature)).toBe(true);
      for (const lower of TIERS.slice(0, TIERS.indexOf(found))) expect(tierAllows(lower, feature)).toBe(false);
    }
  });

  it("recognises only the real tiers", () => {
    for (const t of TIERS) expect(isTier(t)).toBe(true);
    for (const bad of ["pro", "FREE", "", null, undefined, 3]) expect(isTier(bad)).toBe(false);
  });

  it("builds the plan the app shows from a tier and the gym's usage", () => {
    const plan = planInfoOf("STARTER", { members: 12, staff: 0 });
    expect(plan).toMatchObject({ tier: "STARTER", label: "Starter", memberLimit: 50, staffLimit: 0, members: 12, staff: 0 });
    expect(plan.features.checkin).toBe(false);
  });
});
