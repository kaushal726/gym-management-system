/* Members: four tabs (Active, Expired, Dues, Leads), search by name or mobile, a few small pills inside the open tab (same rules
 * as the dashboard counts), and the list, A to Z with a letter bar to jump through it. Each filter has its own natural order, so
 * there is no sort switch: new requests newest first, plans ending soonest first, everything else by name. Search spans all members except in Dues, where it stays limited to outstanding balances. */
import { useEffect, useMemo, useRef, useState } from "react";
import {
  PiMagnifyingGlassBold,
  PiPlusBold,
  PiUsersThreeDuotone,
} from "react-icons/pi";
import type { MemberFilter, MemberListItem } from "../../../../shared/api.ts";
import { MEMBER_FILTERS } from "../../../../shared/api.ts";
import { FILTER_LABEL } from "../../../../shared/filters.ts";
import {
  MEMBER_TABS,
  normalizeFilter,
  tabOf,
} from "../../../../shared/memberTabs.ts";
import { localToday } from "../../lib/format.ts";
import { groupByLetter } from "../../lib/letterGroups.ts";
import { navigate, useQueryParam } from "../../lib/router.tsx";
import { useApi } from "../../lib/useApi.ts";
import { Button } from "../../components/ui/Button.tsx";
import { FilterPills } from "../../components/ui/FilterPills.tsx";
import { GenderFilter, type GenderChoice } from "./GenderFilter.tsx";
import { LetterRail } from "../../components/ui/LetterRail.tsx";
import { TabSwitch } from "../../components/ui/TabSwitch.tsx";
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
  Notice,
} from "../../components/ui/Feedback.tsx";
import { useAdmin } from "./AdminShell.tsx";
import { JUMP_GAP_PX, scrollToLetter, topBarBottom } from "./letterJump.ts";
import { MemberFormSheet } from "./MemberFormSheet.tsx";
import { MemberListRow } from "./MemberListRow.tsx";
import { DuesPayment } from "./DuesPayment.tsx";
import { useToast } from "../../components/ui/Toast.tsx";
import { MembersTable } from "./MembersTable.tsx";

const SEARCH_DELAY_MS = 250;

/** Filters whose own order matters more than the name: new requests newest first, ending plans soonest first. */
const OWN_ORDER: ReadonlySet<MemberFilter> = new Set(["pending", "expiring"]);
/** A short list is easy to scan, so letter headings and the letter bar show only from this many members. */
const LETTER_RAIL_MIN = 10;

export function MembersPage() {
  const { gymId, base, gym, reloadGym } = useAdmin();
  const filterParam = useQueryParam("filter");
  const filter = normalizeFilter(
    (MEMBER_FILTERS as readonly string[]).includes(filterParam ?? "")
      ? (filterParam as MemberFilter)
      : "all",
  );
  const tab = tabOf(filter);
  const genderParam = useQueryParam("gender");
  const gender: GenderChoice =
    genderParam === "MALE" || genderParam === "FEMALE" ? genderParam : "ALL";
  const addOpen = useQueryParam("add") === "1";
  const toast = useToast();
  const [payer, setPayer] = useState<MemberListItem | null>(null);
  const onPay = filter === "dues" ? setPayer : undefined;
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(query), SEARCH_DELAY_MS);
    return () => window.clearTimeout(t);
  }, [query]);

  const { data, error, loading, reload } = useApi<{
    items: MemberListItem[];
    counts: Record<MemberFilter, number>;
  }>(
    `/gyms/${gymId}/members?filter=${debounced && filter !== "dues" ? "all" : filter}&q=${encodeURIComponent(debounced)}${gender === "ALL" ? "" : `&gender=${gender}`}`,
  );
  // The address keeps the tab, pill and gender, so a refresh or a shared link opens the same list.
  const listUrl = (f: MemberFilter, g: GenderChoice = gender) => {
    const params = new URLSearchParams();
    if (f !== MEMBER_TABS[0].filter) params.set("filter", f);
    if (g !== "ALL") params.set("gender", g);
    const query = params.toString();
    return query ? `${base}/members?${query}` : `${base}/members`;
  };
  const setFilter = (f: MemberFilter) =>
    navigate(listUrl(f), { replace: true });
  const setGender = (g: GenderChoice) =>
    navigate(listUrl(filter, g), { replace: true });

  const items = data?.items ?? [];
  const byName = !OWN_ORDER.has(filter);
  const groups = useMemo(
    () => (byName ? groupByLetter(items, (m) => m.name) : []),
    [byName, items],
  );
  const lettered =
    byName &&
    !debounced &&
    items.length >= LETTER_RAIL_MIN &&
    groups.length > 1;
  const shown = byName ? groups.flatMap((g) => g.items) : items;
  const available = useMemo(
    () => new Set(groups.map((g) => g.letter)),
    [groups],
  );
  const pills = tab.pills;

  const list = useRef<HTMLDivElement>(null);
  // The letter bar starts beside the first member, then stays just under the top bar once the list scrolls up.
  const railTop = () =>
    Math.max(list.current?.getBoundingClientRect().top ?? 0, topBarBottom()) +
    JUMP_GAP_PX;

  return (
    <div className="page">
      <h1 className="sr-only">Members</h1>
      {gym.plan.members >= gym.plan.memberLimit && (
        <Notice tone="warning">
          Your plan allows {gym.plan.memberLimit} members and all of them are
          used. To add more, please upgrade your GymDesk plan.
        </Notice>
      )}

      <div className="card">
        <div className="card__bar card__bar--tools">
          <TabSwitch
            value={tab.id}
            onChange={(id) =>
              setFilter(MEMBER_TABS.find((t) => t.id === id)!.filter)
            }
            label="Member groups"
            options={MEMBER_TABS.map((t) => ({
              value: t.id,
              label: t.label,
              count: data?.counts[t.filter],
            }))}
          />
          <div className="find-row">
            <div className="input-affix">
              <PiMagnifyingGlassBold
                className="input-affix__prefix"
                aria-hidden
              />
              <input
                className="input"
                type="search"
                placeholder="Search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search members"
              />
            </div>
            <GenderFilter value={gender} onChange={setGender} />
          </div>
          {pills.length > 1 && !debounced && (
            <FilterPills
              value={filter}
              onChange={setFilter}
              label={`Show ${tab.label.toLowerCase()} members`}
              options={pills.map((p) => ({
                value: p.filter,
                label: p.label,
                count: data?.counts[p.filter],
              }))}
            />
          )}
        </div>
        {error && (!data || filter === "dues") ? (
          <ErrorState message={error.message} onRetry={reload} />
        ) : loading && !data ? (
          <ListSkeleton rows={6} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<PiUsersThreeDuotone />}
            title={
              debounced
                ? "No match"
                : filter === "current"
                  ? "No members yet"
                  : filter === "dues" ? "No outstanding dues" : `No ${FILTER_LABEL[filter].toLowerCase()} members`
            }
            text={
              debounced
                ? "Try another name or number."
                : filter === "current"
                  ? "Add your first member, or put the QR code on the wall so people can sign up."
                  : "Nobody is here right now."
            }
            action={
              debounced ? (
                <Button onClick={() => setQuery("")}>Clear search</Button>
              ) : filter === "current" ? (
                <Button
                  variant="primary"
                  icon={<PiPlusBold />}
                  onClick={() => navigate(`${base}/members?add=1`)}
                >
                  Add member
                </Button>
              ) : (
                <Button onClick={() => setFilter(MEMBER_TABS[0].filter)}>
                  Show active members
                </Button>
              )
            }
          />
        ) : (
          <div ref={list}>
            <div className="mlist only-phone" data-rail={lettered || undefined}>
              {lettered
                ? groups.map((g) => (
                    <section key={g.letter} aria-label={g.letter}>
                      <h2 className="letter-head" data-letter-group={g.letter}>
                        {g.letter}
                      </h2>
                      {g.items.map((m) => (
                        <MemberListRow
                          key={m.id}
                          member={m}
                          onPay={onPay}
                          href={`${base}/members/${m.id}`}
                        />
                      ))}
                    </section>
                  ))
                : shown.map((m) => (
                    <MemberListRow
                      key={m.id}
                      member={m}
                      onPay={onPay}
                      href={`${base}/members/${m.id}`}
                    />
                  ))}
            </div>
            <div className="only-desktop" data-rail={lettered || undefined}>
              <MembersTable
                items={shown}
                onPay={onPay}
                groups={lettered ? groups : undefined}
                base={base}
              />
            </div>
            {lettered && (
              <LetterRail
                available={available}
                onJump={scrollToLetter}
                label="Jump to a letter"
                topAt={railTop}
              />
            )}
          </div>
        )}
      </div>

      <button
        type="button"
        className="fab"
        aria-label="Add member"
        onClick={() => navigate(`${base}/members?add=1`)}
      >
        <PiPlusBold aria-hidden />
        <span>Add</span>
      </button>

      {payer && (
        <DuesPayment
          key={payer.id}
          gymId={gymId}
          member={payer}
          onClose={() => setPayer(null)}
          onDone={(message) => {
            setPayer(null);
            toast(message);
            reload();
          }}
        />
      )}
      <MemberFormSheet
        open={addOpen}
        gymId={gymId}
        today={localToday()}
        batches={gym.batches}
        onClose={() => navigate(listUrl(filter), { replace: true })}
        onSaved={(id) => {
          reloadGym();
          navigate(`${base}/members/${id}?activate=1`);
        }}
      />
    </div>
  );
}
