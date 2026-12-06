import { describe, expect, it } from "vitest";
import { MEMBER_FILTERS } from "../shared/api.ts";
import { MEMBER_TABS, normalizeFilter, tabOf } from "../shared/memberTabs.ts";

describe("member tabs", () => {
  it("gives every filter a tab, so every dashboard link still opens somewhere", () => {
    const homed = new Set(MEMBER_TABS.flatMap((t) => t.pills.map((p) => p.filter)));
    for (const f of MEMBER_FILTERS) expect(homed.has(normalizeFilter(f))).toBe(true);
  });

  it("opens the right tab for the filters the dashboard links to", () => {
    expect(tabOf("expiring").id).toBe("active");
    expect(tabOf("frozen").id).toBe("active");
    expect(tabOf("grace").id).toBe("expired");
    expect(tabOf("expired").id).toBe("expired");
    expect(tabOf("dues").id).toBe("dues");
    expect(tabOf("pending").id).toBe("leads");
    expect(tabOf("archived").id).toBe("leads");
    expect(tabOf("all").id).toBe("active");
  });

  it("starts every tab's pills with the whole tab", () => {
    for (const t of MEMBER_TABS) expect(t.pills[0].filter).toBe(t.filter);
  });
});
