import { describe, expect, it } from "vitest";
import { followupNudge } from "../shared/followupNudge.ts";

describe("followupNudge", () => {
  it("sends nothing when nobody is waiting and no plan ends this week", () => {
    expect(followupNudge({ waiting: 0, expiring: 0 })).toBeNull();
  });

  it("keeps the old wording and the follow-up list when only follow-ups are waiting", () => {
    expect(followupNudge({ waiting: 3, expiring: 0 })).toEqual({
      title: "Follow-ups for today",
      body: "3 members are waiting for a call or message. Tap to open the list.",
      page: "followups",
    });
    expect(followupNudge({ waiting: 1, expiring: 0 })?.body).toBe("1 member is waiting for a call or message. Tap to open the list.");
  });

  it("opens the expiring members when only plans are ending", () => {
    expect(followupNudge({ waiting: 0, expiring: 5 })).toEqual({
      title: "Follow-ups for today",
      body: "5 plans end within a week. Tap to open the list.",
      page: "members?filter=expiring",
    });
    expect(followupNudge({ waiting: 0, expiring: 1 })?.body).toBe("1 plan ends within a week. Tap to open the list.");
  });

  it("says both and opens the follow-up list when there are both", () => {
    expect(followupNudge({ waiting: 2, expiring: 4 })).toEqual({
      title: "Follow-ups for today",
      body: "2 members are waiting for a call or message. 4 plans end within a week. Tap to open the list.",
      page: "followups",
    });
  });
});
