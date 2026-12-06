/* The Members page shows four tabs. Each tab is one main filter, and may split into a few smaller pills inside it, so every
 * filter the dashboard links to still has a home. Pure, so the mapping is easy to test. */
import type { MemberFilter } from "./api.ts";

export const MEMBER_TAB_IDS = ["active", "expired", "dues", "leads"] as const;
export type MemberTabId = (typeof MEMBER_TAB_IDS)[number];

export interface MemberPill {
  filter: MemberFilter;
  label: string;
}

export interface MemberTab {
  id: MemberTabId;
  label: string;
  /** The filter that lists the whole tab, and that gives the tab's count. */
  filter: MemberFilter;
  /** The smaller groups inside the tab, the whole tab first. A tab with one pill shows none. */
  pills: readonly MemberPill[];
}

export const MEMBER_TABS: readonly MemberTab[] = [
  {
    id: "active",
    label: "Active",
    filter: "current",
    pills: [
      { filter: "current", label: "All" },
      { filter: "expiring", label: "Ending soon" },
      { filter: "frozen", label: "On hold" },
    ],
  },
  {
    id: "expired",
    label: "Expired",
    filter: "lapsed",
    pills: [
      { filter: "lapsed", label: "All" },
      { filter: "grace", label: "In grace" },
      { filter: "expired", label: "Ended" },
    ],
  },
  { id: "dues", label: "Dues", filter: "dues", pills: [{ filter: "dues", label: "All" }] },
  {
    id: "leads",
    label: "Leads",
    filter: "prospects",
    pills: [
      { filter: "prospects", label: "All" },
      { filter: "pending", label: "Pending" },
      { filter: "leads", label: "Enquiries" },
      { filter: "archived", label: "Archived" },
    ],
  },
];

/** Older links (the dashboard, a bookmark) can name any filter. The page opens the tab that holds it. */
const ALIAS: Partial<Record<MemberFilter, MemberFilter>> = { all: "current", active: "current" };

export function normalizeFilter(filter: MemberFilter): MemberFilter {
  return ALIAS[filter] ?? filter;
}

export function tabOf(filter: MemberFilter): MemberTab {
  const f = normalizeFilter(filter);
  return MEMBER_TABS.find((t) => t.pills.some((p) => p.filter === f)) ?? MEMBER_TABS[0];
}
