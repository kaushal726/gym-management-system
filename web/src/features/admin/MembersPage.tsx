/* Members: filter pills (same rules as the dashboard counts), search by name or phone, add a walk-in. Newest first by default;
 * the A-Z order puts names under letter headings, and a letter bar on the right jumps to a letter (tapping it switches to A-Z). */
import { useEffect, useMemo, useRef, useState } from "react";
import { PiMagnifyingGlassBold, PiPlusBold, PiSortAscendingBold, PiUsersThreeDuotone } from "react-icons/pi";
import type { MemberFilter, MemberListItem } from "../../../../shared/api.ts";
import { MEMBER_FILTERS } from "../../../../shared/api.ts";
import { FILTER_LABEL } from "../../../../shared/filters.ts";
import { localToday } from "../../lib/format.ts";
import { groupByLetter } from "../../lib/letterGroups.ts";
import { navigate, useQueryParam } from "../../lib/router.tsx";
import { useApi } from "../../lib/useApi.ts";
import { Button } from "../../components/ui/Button.tsx";
import { FilterPills } from "../../components/ui/FilterPills.tsx";
import { LetterRail } from "../../components/ui/LetterRail.tsx";
import { EmptyState, ErrorState, ListSkeleton, Notice } from "../../components/ui/Feedback.tsx";
import { useAdmin } from "./AdminShell.tsx";
import { MemberFormSheet } from "./MemberFormSheet.tsx";
import { MemberRow } from "./MemberRow.tsx";
import { MembersTable } from "./MembersTable.tsx";

const SEARCH_DELAY_MS = 250;
const VISIBLE_FILTERS: MemberFilter[] = MEMBER_FILTERS.filter((f) => f !== "frozen");
/** A short list is easy to scan, so the letter bar shows only from this many members. */
const LETTER_RAIL_MIN = 10;
/** Room left above a letter heading after a jump, so it doesn't touch the top bar. */
const JUMP_GAP_PX = 8;

/** Where the phone's sticky top bar ends on screen (0 on a wide screen, which has none). */
function topBarBottom(): number {
  return document.querySelector<HTMLElement>(".screen-top")?.getBoundingClientRect().bottom ?? 0;
}

/** Scrolls the list so the heading of `letter` sits just under the phone's top bar. */
function scrollToLetter(letter: string) {
  const heading = [...document.querySelectorAll<HTMLElement>(`[data-letter-group="${letter}"]`)].find((el) => el.offsetParent !== null);
  const scroller = heading?.closest<HTMLElement>(".shell__scroll");
  if (!heading || !scroller) return;
  const top = scroller.scrollTop + heading.getBoundingClientRect().top - Math.max(topBarBottom(), scroller.getBoundingClientRect().top) - JUMP_GAP_PX;
  scroller.scrollTo({ top, behavior: "auto" });
}

export function MembersPage() {
  const { gymId, base, gym, reloadGym } = useAdmin();
  const filterParam = useQueryParam("filter");
  const filter: MemberFilter = (MEMBER_FILTERS as readonly string[]).includes(filterParam ?? "") ? (filterParam as MemberFilter) : "all";
  const byName = useQueryParam("sort") === "az";
  const addOpen = useQueryParam("add") === "1";
  const [pendingLetter, setPendingLetter] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(query), SEARCH_DELAY_MS);
    return () => window.clearTimeout(t);
  }, [query]);

  const { data, error, loading, reload } = useApi<{ items: MemberListItem[]; counts: Record<MemberFilter, number> }>(
    `/gyms/${gymId}/members?filter=${filter}&q=${encodeURIComponent(debounced)}`,
  );
  const listUrl = (f: MemberFilter, az: boolean) => {
    const params = new URLSearchParams();
    if (f !== "all") params.set("filter", f);
    if (az) params.set("sort", "az");
    const qs = params.toString();
    return `${base}/members${qs ? `?${qs}` : ""}`;
  };
  const setFilter = (f: MemberFilter) => navigate(listUrl(f, byName), { replace: true });
  const setByName = (az: boolean) => navigate(listUrl(filter, az), { replace: true });

  const groups = useMemo(() => groupByLetter(data?.items ?? [], (m) => m.name), [data?.items]);
  const available = useMemo(() => new Set(groups.map((g) => g.letter)), [groups]);
  const showRail = (data?.items.length ?? 0) >= LETTER_RAIL_MIN && groups.length > 1;

  // A letter tapped in newest-first order switches to A-Z; the jump waits until the headings are on screen.
  useEffect(() => {
    if (!byName || !pendingLetter) return;
    scrollToLetter(pendingLetter);
    setPendingLetter(null);
  }, [byName, pendingLetter]);
  const list = useRef<HTMLDivElement>(null);
  // The letter bar starts beside the first member, then stays just under the top bar once the list scrolls up.
  const railTop = () => Math.max(list.current?.getBoundingClientRect().top ?? 0, topBarBottom()) + JUMP_GAP_PX;
  const jump = (letter: string) => {
    if (byName) return scrollToLetter(letter);
    setPendingLetter(letter);
    setByName(true);
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Members</h1>
          <p>{data ? `${data.counts.all} people` : " "}</p>
        </div>
      </div>
      {gym.plan.members >= gym.plan.memberLimit && (
        <Notice tone="warning">Your plan allows {gym.plan.memberLimit} members and all of them are used. To add more, please upgrade your GymDesk plan.</Notice>
      )}

      <div className="card">
        <div className="card__bar card__bar--tools">
          <div className="members-search">
            <div className="input-affix">
              <PiMagnifyingGlassBold className="input-affix__prefix" aria-hidden />
              <input className="input" type="search" placeholder="Search name or mobile" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search members" />
            </div>
            <button type="button" className="chip members-search__sort" aria-pressed={byName} onClick={() => setByName(!byName)} title={byName ? "Show newest first" : "Sort by name"}>
              <PiSortAscendingBold aria-hidden />
              A-Z
            </button>
          </div>
          <FilterPills value={filter} onChange={setFilter} label="Show members" options={VISIBLE_FILTERS.map((f) => ({ value: f, label: FILTER_LABEL[f], count: data?.counts[f] }))} />
        </div>
        {error && !data ? (
          <ErrorState message={error.message} onRetry={reload} />
        ) : loading && !data ? (
          <ListSkeleton rows={6} />
        ) : data && data.items.length === 0 ? (
          <EmptyState
            icon={<PiUsersThreeDuotone />}
            title={debounced ? "No match" : filter === "all" ? "No members yet" : `No ${FILTER_LABEL[filter].toLowerCase()} members`}
            text={debounced ? "Try another name or number." : filter === "all" ? "Add your first member, or put the QR code on the wall so people can sign up." : undefined}
            action={
              filter === "all" && !debounced ? (
                <Button variant="primary" icon={<PiPlusBold />} onClick={() => navigate(`${base}/members?add=1`)}>
                  Add member
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div ref={list}>
            <div className="list only-phone" data-rail={showRail || undefined}>
              {byName
                ? groups.map((g) => (
                    <section key={g.letter} aria-label={g.letter}>
                      <h2 className="letter-head" data-letter-group={g.letter}>
                        {g.letter}
                      </h2>
                      {g.items.map((m) => (
                        <MemberRow key={m.id} member={m} href={`${base}/members/${m.id}`} />
                      ))}
                    </section>
                  ))
                : data?.items.map((m) => <MemberRow key={m.id} member={m} href={`${base}/members/${m.id}`} />)}
            </div>
            <div className="only-desktop" data-rail={showRail || undefined}>
              <MembersTable items={data?.items ?? []} groups={byName ? groups : undefined} base={base} />
            </div>
            {showRail && <LetterRail available={available} onJump={jump} label="Jump to a letter" topAt={railTop} />}
          </div>
        )}
      </div>

      <button type="button" className="fab" onClick={() => navigate(`${base}/members?add=1`)}>
        <PiPlusBold aria-hidden />
        <span>Add member</span>
      </button>

      <MemberFormSheet
        open={addOpen}
        gymId={gymId}
        today={localToday()}
        batches={gym.batches}
        onClose={() => navigate(listUrl(filter, byName), { replace: true })}
        onSaved={(id) => {
          reloadGym();
          navigate(`${base}/members/${id}?activate=1`);
        }}
      />
    </div>
  );
}
