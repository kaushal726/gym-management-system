import { describe, expect, it } from "vitest";
import type { MemberListItem } from "../shared/api.ts";
import { formatAgo } from "../web/src/lib/format.ts";
import { memberFact } from "../web/src/features/admin/memberFact.ts";

function member(over: Partial<MemberListItem>): MemberListItem {
  return {
    id: "m1",
    name: "Test Member",
    phone: "9876543210",
    pictureUrl: null,
    status: "JOINED",
    source: "DESK",
    requestNo: null,
    archived: false,
    createdAt: "2026-11-20T10:00:00.000Z",
    linked: true,
    state: "ACTIVE",
    planName: "Monthly",
    endDate: "2026-12-17",
    daysLeft: 19,
    daysSinceEnd: null,
    hasUpcoming: false,
    duePaise: 0,
    ptActive: false,
    lastVisit: null,
    batch: null,
    gender: null,
    ...over,
  };
}

describe("memberFact", () => {
  it("shows the plan and days left for an active member", () => {
    expect(memberFact(member({}))).toEqual({ text: "Monthly · 19 days left" });
  });
  it("warns when the plan ends within a week, and on the last day", () => {
    expect(memberFact(member({ daysLeft: 7 }))).toEqual({ text: "7 days left", tone: "warning" });
    expect(memberFact(member({ daysLeft: 1 }))).toEqual({ text: "1 day left", tone: "warning" });
    expect(memberFact(member({ daysLeft: 0 }))).toEqual({ text: "Last day today", tone: "warning" });
  });
  it("says how long ago a plan ended: amber in grace, red once expired", () => {
    expect(memberFact(member({ state: "GRACE", daysLeft: null, daysSinceEnd: 2 }))).toEqual({ text: "Ended 2 days ago · can still come", tone: "warning" });
    expect(memberFact(member({ state: "EXPIRED", daysLeft: null, daysSinceEnd: 6 }))).toEqual({ text: "Ended 6 days ago", tone: "danger" });
    expect(memberFact(member({ state: "EXPIRED", daysLeft: null, daysSinceEnd: 0 }))).toEqual({ text: "Ended today", tone: "danger" });
  });
  it("covers a plan on hold, one not started, and no plan", () => {
    expect(memberFact(member({ state: "FROZEN", daysLeft: 20 }))).toEqual({ text: "On hold · 20 days left", tone: "muted" });
    expect(memberFact(member({ state: "UPCOMING", endDate: null })).text).toBe("Starts soon");
    expect(memberFact(member({ state: "NO_PLAN", planName: null, endDate: null, daysLeft: null }))).toEqual({ text: "No plan yet", tone: "muted" });
  });
  it("tells pending requests and leads apart from members", () => {
    expect(memberFact(member({ status: "PENDING", requestNo: 12 }))).toEqual({ text: "Waiting at the desk · #12", tone: "warning" });
    expect(memberFact(member({ status: "PENDING" })).text).toBe("Waiting at the desk");
    expect(memberFact(member({ status: "LEAD" }))).toEqual({ text: `Enquired ${formatAgo("2026-11-20T10:00:00.000Z")}`, tone: "muted" });
  });
});
