/* The staff app frame: sidebar on desktop; top bar, bottom nav and a "More" sheet on phones. */
import { AnnouncementSheet } from "../announcements/AnnouncementSheet.tsx";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { PiArrowsClockwiseBold, PiBuildingsBold, PiChartBarBold, PiCheckSquareBold, PiGearSixBold, PiGlobeHemisphereEastBold, PiHouseBold, PiListBold, PiLockSimpleBold, PiPhoneCallBold, PiPlusBold, PiQrCodeBold, PiRepeatBold, PiShieldCheckBold, PiSignOutBold, PiStackBold, PiUserCheckBold, PiUsersThreeBold } from "react-icons/pi";
import type { GymSettings, PlatformGymDetail, StaffGym } from "../../../../shared/api.ts";
import type { StaffRole } from "../../../../shared/constants.ts";
import type { TierFeature } from "../../../../shared/tiers.ts";
import { syncCheckins } from "../../lib/offlineCheckins.ts";
import { ROLE_LABEL } from "../../lib/states.ts";
import { Link, matchPath, navigate, usePath } from "../../lib/router.tsx";
import { useSession } from "../../lib/session.tsx";
import { useApi } from "../../lib/useApi.ts";
import { Avatar, Skeleton } from "../../components/ui/Feedback.tsx";
import { Button, ButtonLink, IconButton } from "../../components/ui/Button.tsx";
import { Sheet } from "../../components/ui/Sheet.tsx";
import { useToast } from "../../components/ui/Toast.tsx";
import { BrandMark } from "../../components/ui/Brand.tsx";
import { StatusScreen } from "../../components/layout/StatusScreen.tsx";
import { ApiRequestError } from "../../lib/api.ts";
import { gymIsOpen } from "../../../../shared/saas.ts";
import { PlanAlert } from "./PlanStatus.tsx";
import { ScreenTop } from "../../components/layout/ScreenTop.tsx";
import { MadeBy } from "../../components/ui/MadeBy.tsx";
import { ScrollTopButton } from "../../components/ui/ScrollTopButton.tsx";
import { ThemeCycleButton, ThemePicker } from "../../components/ui/ThemePicker.tsx";

interface AdminContextValue {
  gymId: string;
  /** The gym's own GymDesk plan: access and valid-till date. */
  plan: Pick<StaffGym, "access" | "validTill">;
  role: StaffRole;
  isOwner: boolean;
  gym: GymSettings;
  reloadGym: () => void;
  /** Asks again how many follow-ups are open (after one is marked done). */
  reloadFollowups: () => void;
  base: string;
  /** The platform admin or view-only team looking at a gym that isn't theirs: every page shows what the owner sees, and changes are refused. */
  viewing: boolean;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function useAdmin(): AdminContextValue {
  const value = useContext(AdminContext);
  if (!value) throw new Error("useAdmin outside AdminShell");
  return value;
}

interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
  ownerOnly?: boolean;
  needsCheckin?: boolean;
  /** The tier feature this page needs. Without it in the plan, the item shows a lock and the page says which plan has it. */
  feature?: TierFeature;
  locked?: boolean;
  group?: "main" | "manage";
  /** A count shown on the item when it is above zero. */
  badge?: number;
}

function navItems(base: string, openFollowups: number): NavItem[] {
  return [
    { href: base, label: "Today", icon: <PiHouseBold />, group: "main" },
    { href: `${base}/followups`, label: "Follow-ups", icon: <PiPhoneCallBold />, group: "main", badge: openFollowups },
    { href: `${base}/members`, label: "Members", icon: <PiUsersThreeBold />, group: "main" },
    { href: `${base}/checkins`, label: "Check-ins", icon: <PiCheckSquareBold />, needsCheckin: true, group: "main" },
    { href: `${base}/plans`, label: "Plans", icon: <PiStackBold />, group: "manage" },
    { href: `${base}/qr`, label: "Gym QR", icon: <PiQrCodeBold />, group: "manage" },
    { href: `${base}/website`, label: "Website", icon: <PiGlobeHemisphereEastBold />, ownerOnly: true, feature: "website", group: "manage" },
    { href: `${base}/reports`, label: "Reports", icon: <PiChartBarBold />, ownerOnly: true, feature: "reports", group: "manage" },
    { href: `${base}/staff`, label: "Staff", icon: <PiUserCheckBold />, ownerOnly: true, group: "manage" },
    { href: `${base}/settings`, label: "Settings", icon: <PiGearSixBold />, group: "manage" },
    { href: `${base}/audit`, label: "Audit log", icon: <PiShieldCheckBold />, ownerOnly: true, feature: "auditLog", group: "manage" },
  ];
}

/** The item's icon, with its count on a small dot when there is one. */
function NavIcon({ item }: { item: NavItem }) {
  return (
    <span className="nav-icon">
      {item.icon}
      {item.locked && <PiLockSimpleBold className="nav-lock" aria-label="Not in your plan" />}
      {item.badge != null && item.badge > 0 && <span className="nav-badge" aria-label={`${item.badge} open`}>{item.badge > 99 ? "99+" : item.badge}</span>}
    </span>
  );
}

function isCurrent(path: string, href: string, base: string) {
  return href === base ? path === base : path === href || path.startsWith(`${href}/`);
}

/** Buttons to the other gyms this person works at, if any. */
function otherGymButtons(staffOf: StaffGym[], gymId: string) {
  const others = staffOf.filter((s) => s.gymId !== gymId && gymIsOpen(s.access));
  if (others.length === 0) return undefined;
  return (
    <>
      {others.map((g) => (
        <ButtonLink key={g.gymId} href={`/admin/${g.gymId}`} variant="primary" icon={<PiRepeatBold />}>
          Open {g.gymName}
        </ButtonLink>
      ))}
    </>
  );
}

function ShellSkeleton() {
  return (
    <div className="shell">
      <div className="shell__main">
        <div className="page">
          <Skeleton width={180} height={28} />
          <Skeleton height={120} radius={12} />
        </div>
      </div>
    </div>
  );
}

/** The public page that sells GymDesk, with every plan and its price. */
const PLANS_PAGE_PATH = "/gym-membership-management-software/";

export function AdminShell({ gymId, children }: { gymId: string; children: ReactNode }) {
  const { session, signOut } = useSession();
  const path = usePath();
  const toast = useToast();
  const [moreOpen, setMoreOpen] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const ownStaff = session?.staffOf.find((s) => s.gymId === gymId);
  const viewing = !ownStaff && !!(session?.isPlatformAdmin || session?.isPlatformViewer);
  const viewedGym = useApi<PlatformGymDetail>(viewing ? `/platform/gyms/${gymId}` : null);
  const staff: StaffGym | undefined = ownStaff ?? (viewedGym.data ? { gymId, gymName: viewedGym.data.gym.name, gymSlug: viewedGym.data.gym.slug, role: "OWNER", access: viewedGym.data.gym.access, validTill: viewedGym.data.gym.validTill } : undefined);
  const gym = useApi<GymSettings>(staff ? `/gyms/${gymId}/settings` : null);
  const followups = useApi<{ open: number }>(staff ? `/gyms/${gymId}/followups/count` : null);
  const base = `/admin/${gymId}`;

  useEffect(() => {
    const sync = () =>
      void syncCheckins().then((n) => {
        if (n > 0) toast(`${n} offline check-in${n === 1 ? "" : "s"} synced`);
      });
    sync();
    window.addEventListener("online", sync);
    return () => window.removeEventListener("online", sync);
  }, [toast]);

  if (!staff && viewing && viewedGym.loading) return <ShellSkeleton />;
  if (!staff) {
    return (
      <StatusScreen
        art="locked"
        title="You're not on this gym's team"
        text="This Gmail isn't added to this gym. Ask the gym owner to add it under Staff, or sign in with the Gmail they added."
        actions={
          session?.isPlatformAdmin || session?.isPlatformViewer ? (
            <ButtonLink href="/platform" variant="primary" icon={<PiBuildingsBold />}>
              Open platform console
            </ButtonLink>
          ) : (
            otherGymButtons(session?.staffOf ?? [], gymId)
          )
        }
      />
    );
  }
  const pausedByServer = gym.error instanceof ApiRequestError && gym.error.code === "GYM_PAUSED";
  if (!viewing && (!gymIsOpen(staff.access) || pausedByServer)) {
    return (
      <StatusScreen
        art="sleeping"
        title={staff.access === "ARCHIVED" ? `${staff.gymName} is closed on GymDesk` : `${staff.gymName} is paused`}
        text="Members can still see their own plans. To get the desk running again, please contact GymDesk support."
        actions={otherGymButtons(session!.staffOf, gymId)}
      />
    );
  }
  if (gym.error && !gym.data) {
    return (
      <StatusScreen
        art="lost"
        title="Couldn't open the gym"
        text={gym.error.message}
        actions={
          <Button variant="primary" icon={<PiArrowsClockwiseBold />} onClick={gym.reload}>
            Try again
          </Button>
        }
      />
    );
  }
  if (!gym.data) return <ShellSkeleton />;

  const isOwner = staff.role === "OWNER";
  const { features } = gym.data.plan;
  /** What the header says about the person: their role, and for the owner the GymDesk plan after it. */
  const roleLine = viewing ? "Owner's view" : ROLE_LABEL[staff.role];
  const items = navItems(base, followups.data?.open ?? 0)
    .filter((i) => (!i.ownerOnly || isOwner) && (!i.needsCheckin || gym.data!.checkinEnabled))
    .map((i) => ({ ...i, locked: i.feature != null && !features[i.feature] }));
  const otherGyms = session!.staffOf.filter((s) => s.gymId !== gymId);
  const bottom = items.slice(0, 3);
  const current = items.find((i) => isCurrent(path, i.href, base));

  return (
    <AdminContext.Provider value={{ gymId, plan: { access: staff.access, validTill: staff.validTill }, role: staff.role, isOwner, gym: gym.data, reloadGym: gym.reload, reloadFollowups: followups.reload, base, viewing }}>
      <div className="shell">
        <aside className="shell__sidebar" aria-label="Main">
          <div className="brand">
            <BrandMark size={36} />
            <div style={{ minWidth: 0 }}>
              <div className="brand__name">{gym.data.name}</div>
              <div className="brand__sub">{isOwner ? `${roleLine} · ${gym.data.plan.label}` : roleLine}</div>
            </div>
          </div>
          <ButtonLink href={`${base}/members?add=1`} variant="accent" block icon={<PiPlusBold />}>
            Add member
          </ButtonLink>
          <nav className="side-nav" style={{ marginTop: 16 }}>
            {viewing && (
              <Link href={`/platform/gyms/${gymId}`} className="side-nav__item">
                <PiBuildingsBold />
                Back to platform
              </Link>
            )}
            {items
              .filter((i) => i.group === "main")
              .map((i) => (
                <Link key={i.href} href={i.href} className="side-nav__item" aria-current={isCurrent(path, i.href, base) ? "page" : undefined}>
                  <NavIcon item={i} />
                  {i.label}
                </Link>
              ))}
            <span className="side-nav__group">Manage</span>
            {items
              .filter((i) => i.group === "manage")
              .map((i) => (
                <Link key={i.href} href={i.href} className="side-nav__item" aria-current={isCurrent(path, i.href, base) ? "page" : undefined}>
                  <NavIcon item={i} />
                  {i.label}
                </Link>
              ))}
            {otherGyms.length > 0 && (
              <>
                <span className="side-nav__group">Other gyms</span>
                {otherGyms.map((g) => (
                  <Link key={g.gymId} href={`/admin/${g.gymId}`} className="side-nav__item">
                    <PiRepeatBold />
                    {g.gymName}
                  </Link>
                ))}
              </>
            )}
          </nav>
          <div className="side-foot">
            <Avatar name={session!.user!.name} src={session!.user!.pictureUrl} size={32} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="list-row__title" style={{ fontSize: 13 }}>
                {session!.user!.name}
              </div>
              <div className="list-row__sub" style={{ fontSize: 12 }}>
                {session!.user!.email}
              </div>
            </div>
            <ThemeCycleButton />
            <IconButton label="Sign out" icon={<PiSignOutBold />} onClick={() => void signOut().then(() => navigate("/"))} />
          </div>
        </aside>

        <div className="shell__main">
          <div className="shell__scroll" ref={scroller}>
            <ScreenTop
              name={gym.data.name}
              aside={
                <>
                  {isOwner && <span className="screen-top__tag screen-top__tag--plan">{gym.data.plan.label}</span>}
                  {viewing && <span className="screen-top__tag">Owner's view</span>}
                </>
              }
              back={matchPath("/admin/:gymId/members/:memberId", path) ? { href: `${base}/members`, label: "Members" } : undefined}
              bell={{ href: `${base}/followups`, count: followups.data?.open ?? 0 }}
            />
            {!viewing && isOwner && <AnnouncementSheet />}
            {!viewing && <PlanAlert access={staff.access} validTill={staff.validTill} role={staff.role} />}
            {children}
            <MadeBy link={{ href: PLANS_PAGE_PATH, label: "View GymDesk plans and pricing" }} />
          </div>
          <ScrollTopButton scroller={scroller} />
          <nav className="bottom-nav" aria-label="Main">
            {bottom.map((i) => (
              <Link key={i.href} href={i.href} className="bottom-nav__item" aria-current={isCurrent(path, i.href, base) ? "page" : undefined}>
                <NavIcon item={i} />
                {i.label}
              </Link>
            ))}
            <button type="button" className="bottom-nav__item" onClick={() => setMoreOpen(true)} aria-current={current && !bottom.includes(current) ? "page" : undefined}>
              <PiListBold />
              More
            </button>
          </nav>
        </div>
      </div>

      <Sheet open={moreOpen} title="More" onClose={() => setMoreOpen(false)}>
        <div className="list" style={{ margin: "0 -20px" }}>
          {viewing && (
            <Link href={`/platform/gyms/${gymId}`} className="list-row" onClick={() => setMoreOpen(false)}>
              <PiBuildingsBold />
              <span className="list-row__main">
                <span className="list-row__title">Back to platform</span>
              </span>
            </Link>
          )}
          {items.slice(3).map((i) => (
            <Link key={i.href} href={i.href} className="list-row" onClick={() => setMoreOpen(false)}>
              <NavIcon item={i} />
              <span className="list-row__main">
                <span className="list-row__title">{i.label}</span>
              </span>
            </Link>
          ))}
          {otherGyms.map((g) => (
            <Link key={g.gymId} href={`/admin/${g.gymId}`} className="list-row" onClick={() => setMoreOpen(false)}>
              <PiRepeatBold />
              <span className="list-row__main">
                <span className="list-row__title">Switch to {g.gymName}</span>
              </span>
            </Link>
          ))}
          <div style={{ padding: "var(--space-3) var(--space-5)" }}>
            <ThemePicker />
          </div>
          <button type="button" className="list-row" onClick={() => void signOut().then(() => navigate("/"))}>
            <PiSignOutBold />
            <span className="list-row__main">
              <span className="list-row__title">Sign out</span>
              <span className="list-row__sub">{session!.user!.email}</span>
            </span>
          </button>
        </div>
      </Sheet>
    </AdminContext.Provider>
  );
}
