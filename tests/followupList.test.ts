import { describe, expect, it } from "vitest";
import { headline, onePerKey, reminderGroup, stillNeeded, type MemberFacts } from "../shared/followupList.ts";
import { REMINDER_TYPES } from "../shared/reminders.ts";

const facts = (over: Partial<MemberFacts> = {}): MemberFacts => ({ status: "JOINED", chainEndId: "sub2", duePaise: 0, lastVisit: null, active: true, ...over });
const row = (type: (typeof REMINDER_TYPES)[number], forDate: string, subscriptionId: string | null = "sub2") => ({ type, forDate, subscriptionId });

describe("follow-up list", () => {
  it("puts every reminder type in a group", () => {
    for (const t of REMINDER_TYPES) expect(reminderGroup(t)).toBeTruthy();
  });

  it("drops renewal rows once the member renewed (the last plan changed)", () => {
    expect(stillNeeded(row("EXPIRY_M1", "2026-12-01", "sub1"), facts({ chainEndId: "sub2" }))).toBe(false);
    expect(stillNeeded(row("EXPIRY_M1", "2026-12-01", "sub2"), facts({ chainEndId: "sub2" }))).toBe(true);
  });

  it("keeps a dues row only while money is owed", () => {
    expect(stillNeeded(row("DUES", "2026-12-01"), facts({ duePaise: 0 }))).toBe(false);
    expect(stillNeeded(row("DUES", "2026-12-01"), facts({ duePaise: 50_000 }))).toBe(true);
  });

  it("drops a not-coming row once the member visited after it", () => {
    expect(stillNeeded(row("NO_SHOW", "2026-12-01"), facts({ lastVisit: "2026-12-03" }))).toBe(false);
    expect(stillNeeded(row("NO_SHOW", "2026-12-01"), facts({ lastVisit: "2026-11-20" }))).toBe(true);
  });

  it("drops a lead row once the person joined", () => {
    expect(stillNeeded(row("LEAD", "2026-12-01"), facts({ status: "JOINED" }))).toBe(false);
    expect(stillNeeded(row("LEAD", "2026-12-01"), facts({ status: "LEAD" }))).toBe(true);
  });

  it("shows the newest row, and the more urgent one on a tie", () => {
    expect(headline([row("EXPIRY_M5", "2026-12-01"), row("EXPIRY_M1", "2026-12-05")]).type).toBe("EXPIRY_M1");
    expect(headline([row("DUES", "2026-12-05"), row("EXPIRY_0", "2026-12-05")]).type).toBe("EXPIRY_0");
  });

  it("shows each member once, newest first", () => {
    const rows = [
      { ...row("DUES", "2026-12-01"), member: "a" },
      { ...row("DUES", "2026-12-04"), member: "a" },
      { ...row("EXPIRY_0", "2026-12-06"), member: "b" },
    ];
    const out = onePerKey(rows, (r) => r.member);
    expect(out.map((r) => r.member)).toEqual(["b", "a"]);
    expect(out[1].forDate).toBe("2026-12-04");
  });
});
