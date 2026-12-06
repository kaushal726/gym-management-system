/* The one line a member's row in the Members list says under the name: the thing the desk most needs to know about them now.
 * Pure, so every case (active, ending, ended, pending, lead, no plan) is easy to test. */
import type { MemberListItem } from "../../../../shared/api.ts";
import { formatAgo, formatDayMonth, plural } from "../../lib/format.ts";
import { ENDING_SOON_DAYS, type LineTone } from "./memberCardLines.ts";

export interface MemberFact {
  text: string;
  tone?: LineTone | "muted";
}

export function memberFact(m: MemberListItem): MemberFact {
  if (m.status === "PENDING") return { text: `Waiting at the desk${m.requestNo != null ? ` · #${m.requestNo}` : ""}`, tone: "warning" };
  if (m.status === "LEAD") return { text: `Enquired ${formatAgo(m.createdAt)}`, tone: "muted" };
  if (m.status !== "JOINED") return { text: `Signed up ${formatAgo(m.createdAt)}`, tone: "muted" };
  switch (m.state) {
    case "ACTIVE": {
      const left = m.daysLeft ?? 0;
      const when = left === 0 ? "Last day today" : `${plural(left, "day")} left`;
      return left <= ENDING_SOON_DAYS ? { text: when, tone: "warning" } : { text: `${m.planName ?? "Plan"} · ${when}` };
    }
    case "FROZEN":
      return { text: `On hold · ${plural(m.daysLeft ?? 0, "day")} left`, tone: "muted" };
    case "GRACE":
      return { text: `Ended ${agoText(m.daysSinceEnd)} · can still come`, tone: "warning" };
    case "EXPIRED":
      return { text: `Ended ${agoText(m.daysSinceEnd)}`, tone: "danger" };
    case "UPCOMING":
      return { text: m.endDate ? `Starts soon · till ${formatDayMonth(m.endDate)}` : "Starts soon" };
    default:
      return { text: "No plan yet", tone: "muted" };
  }
}

function agoText(days: number | null): string {
  return !days ? "today" : `${plural(days, "day")} ago`;
}
