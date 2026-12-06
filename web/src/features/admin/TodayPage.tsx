/* Today: the staff home. Built like a phone app home: a bold hero with the day's headline numbers, quick
 * actions as round tiles, then what needs attention (waiting at the desk, expiring this week) and, for the
 * owner, today's collection. On desktop the same blocks sit in two columns. */
import { useState } from "react";
import {
  PiCheckCircleDuotone,
  PiCheckSquareDuotone,
  PiClockDuotone,
  PiCurrencyInrDuotone,
  PiPhoneCallDuotone,
  PiQrCodeDuotone,
  PiStackDuotone,
  PiTrayDuotone,
  PiUsersThreeDuotone,
  PiWarningDuotone,
} from "react-icons/pi";
import type { Dashboard } from "../../../../shared/api.ts";
import { PAISE_PER_RUPEE, formatRupees } from "../../../../shared/money.ts";
import { formatDayDate } from "../../lib/format.ts";
import { Link } from "../../lib/router.tsx";
import { useApi } from "../../lib/useApi.ts";
import { useSession } from "../../lib/session.tsx";
import { MODE_LABEL } from "../../lib/states.ts";
import {
  EmptyState,
  ErrorState,
  Skeleton,
} from "../../components/ui/Feedback.tsx";
import { InstallBanner } from "../../components/ui/InstallBanner.tsx";
import { CountUp } from "../../components/ui/CountUp.tsx";
import { Tabs } from "../../components/ui/Tabs.tsx";
import { useAdmin } from "./AdminShell.tsx";
import { MemberRow } from "./MemberRow.tsx";
import { PlanLine } from "./PlanStatus.tsx";

type AttentionTab = "waiting" | "expiring";

function greeting(): string {
  const hour = new Date().getHours();
  return hour < 12
    ? "Good morning"
    : hour < 17
      ? "Good afternoon"
      : "Good evening";
}

function QuickAction({
  href,
  label,
  hint,
  icon,
  tone,
}: {
  href: string;
  label: string;
  hint: string;
  tone: "call" | "done" | "whatsapp" | "money";
  icon: React.ReactNode;
}) {
  return (
    <Link className="quick" href={href}>
      <span className={`quick__icon tone-${tone}`} aria-hidden>
        {icon}
      </span>
      <span className="quick__text">
        <span className="quick__label">{label}</span>
        <span className="quick__hint">{hint}</span>
      </span>
    </Link>
  );
}

function Metric({
  href,
  label,
  value,
  tone,
  icon,
}: {
  href: string;
  label: string;
  value: React.ReactNode;
  tone?: "warning";
  icon: React.ReactNode;
}) {
  return (
    <Link href={href} className={`metric${tone ? ` metric--${tone}` : ""}`}>
      <span className="metric__icon" aria-hidden>
        {icon}
      </span>
      <span className="metric__value">{value}</span>
      <span className="metric__label">{label}</span>
    </Link>
  );
}

/** The same shape and height as the loaded hero (big number, then three figures), so the page does not jump when the data arrives.
 * The heights are the loaded ones: the number 72px and its label 20px under a 6px gap; each figure 25px, a 2px gap, its label 18px. */
function TodayHeroSkeleton() {
  const faint = { opacity: 0.2 };
  return (
    <>
      <div className="today__headline" aria-hidden>
        <Skeleton width={96} height={72} radius={10} style={faint} />
        <span
          style={{
            display: "flex",
            alignItems: "center",
            height: 20,
            marginTop: 6,
          }}
        >
          <Skeleton width={130} height={13} radius={6} style={faint} />
        </span>
      </div>
      <div className="today__strip" aria-hidden>
        {[0, 1, 2].map((i) => (
          <div key={i}>
            <Skeleton width={64} height={25} radius={6} style={faint} />
            <span style={{ display: "flex", alignItems: "center", height: 18 }}>
              <Skeleton width={52} height={12} radius={6} style={faint} />
            </span>
          </div>
        ))}
      </div>
    </>
  );
}

export function TodayPage() {
  const { gymId, base, gym, isOwner, plan } = useAdmin();
  const { session } = useSession();
  const { data, error, loading, reload } = useApi<Dashboard>(
    `/gyms/${gymId}/dashboard`,
  );
  const [tab, setTab] = useState<AttentionTab>("waiting");
  const first = session?.user?.name.split(" ")[0] ?? "there";

  if (error && !data) {
    return (
      <div className="page">
        <ErrorState message={error.message} onRetry={reload} />
      </div>
    );
  }

  return (
    <div className="page today">
      <section className="hero-card today__hero enter">
        <div>
          <p className="hero-card__eyebrow">{formatDayDate()}</p>
          <h1>
            {greeting()}, <em>{first}</em>
          </h1>
        </div>
        {loading && !data ? (
          <TodayHeroSkeleton />
        ) : (
          data && (
            <>
              <Link
                href={`${base}/members?filter=active`}
                className="today__headline"
              >
                <span className="today__big">
                  <CountUp value={data.counts.active} />
                </span>
                <span className="today__big-label">active members</span>
              </Link>
              <div className="today__strip">
                <Link href={`${base}/members?filter=expiring`}>
                  <strong
                    className={data.counts.expiringSoon ? "is-hot" : undefined}
                  >
                    <CountUp value={data.counts.expiringSoon} />
                  </strong>
                  <span>Expiring</span>
                </Link>
                <Link href={`${base}/members?filter=dues`}>
                  <strong
                    className={data.duesTotalPaise ? "is-hot" : undefined}
                  >
                    <CountUp
                      value={data.duesTotalPaise}
                      format={formatRupees}
                      step={PAISE_PER_RUPEE}
                    />
                  </strong>
                  <span>Dues</span>
                </Link>
                {isOwner && data.collectionToday ? (
                  <Link href={`${base}/reports`}>
                    <strong>
                      <CountUp
                        value={data.collectionToday.totalPaise}
                        format={formatRupees}
                        step={PAISE_PER_RUPEE}
                      />
                    </strong>
                    <span>Today</span>
                  </Link>
                ) : (
                  <Link href={`${base}/members?filter=pending`}>
                    <strong
                      className={data.counts.pending ? "is-hot" : undefined}
                    >
                      <CountUp value={data.counts.pending} />
                    </strong>
                    <span>Waiting</span>
                  </Link>
                )}
              </div>
            </>
          )
        )}
      </section>

      <nav className="quick-row enter-stagger" aria-label="Quick actions">
        <QuickAction
          href={`${base}/followups`}
          label="Follow-ups"
          tone="call"
          hint={data ? `${data.counts.openFollowups} open` : "Calls to make"}
          icon={<PiPhoneCallDuotone />}
        />
        <QuickAction
          href={`${base}/members`}
          label="Members"
          tone="done"
          hint="Find or add"
          icon={<PiUsersThreeDuotone />}
        />
        {gym.checkinEnabled ? (
          <QuickAction
            href={`${base}/checkins`}
            label="Check-in"
            tone="whatsapp"
            hint={data ? `${data.counts.checkinsToday} today` : "Who came in"}
            icon={<PiCheckSquareDuotone />}
          />
        ) : (
          <QuickAction
            href={`${base}/plans`}
            label="Plans"
            tone="whatsapp"
            hint="Prices and offers"
            icon={<PiStackDuotone />}
          />
        )}
        <QuickAction
          href={`${base}/qr`}
          label="Gym QR"
          tone="money"
          hint="For sign-ups"
          icon={<PiQrCodeDuotone />}
        />
      </nav>

      <InstallBanner text="Keep the desk one tap away on your phone." />

      {loading && !data ? (
        <div className="card card--pad" style={{ display: "grid", gap: 12 }}>
          <Skeleton height={40} />
          <Skeleton height={56} />
          <Skeleton height={56} />
        </div>
      ) : (
        data && (
          <div className="two-col">
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <section className="card">
                <div className="card__bar">
                  <span className="section__title">Needs attention</span>
                  <Tabs
                    label="Needs attention"
                    value={tab}
                    onChange={setTab}
                    options={[
                      {
                        value: "waiting",
                        label: "Waiting",
                        count: data.counts.pending,
                      },
                      {
                        value: "expiring",
                        label: "Expiring",
                        count: data.counts.expiringSoon,
                      },
                    ]}
                  />
                </div>
                <div key={tab}>
                  {tab === "waiting" ? (
                    data.pending.length === 0 ? (
                      <EmptyState
                        icon={<PiTrayDuotone />}
                        title="No one waiting"
                        text="New sign-ups from the QR code show up here."
                      />
                    ) : (
                      <div className="list enter-stagger">
                        {data.pending.map((m) => (
                          <MemberRow
                            key={m.id}
                            member={m}
                            href={`${base}/members/${m.id}`}
                          />
                        ))}
                      </div>
                    )
                  ) : data.expiringSoon.length === 0 ? (
                    <EmptyState
                      icon={<PiCheckCircleDuotone />}
                      title="Nothing expiring"
                      text="Members whose plan ends in the next 7 days show up here."
                    />
                  ) : (
                    <div className="list enter-stagger">
                      {data.expiringSoon.map((m) => (
                        <MemberRow
                          key={m.id}
                          member={m}
                          href={`${base}/members/${m.id}`}
                        />
                      ))}
                    </div>
                  )}
                </div>
                {(tab === "waiting"
                  ? data.counts.pending > data.pending.length
                  : data.counts.expiringSoon > data.expiringSoon.length) && (
                  <Link
                    href={`${base}/members?filter=${tab === "waiting" ? "pending" : "expiring"}`}
                    className="see-all"
                  >
                    See all
                  </Link>
                )}
              </section>

              <div className="metrics">
                <Metric
                  href={`${base}/members?filter=grace`}
                  label="In grace"
                  value={<CountUp value={data.counts.grace} />}
                  tone={data.counts.grace ? "warning" : undefined}
                  icon={<PiWarningDuotone />}
                />
                <Metric
                  href={`${base}/members?filter=expired`}
                  label="Expired"
                  value={<CountUp value={data.counts.expired} />}
                  icon={<PiClockDuotone />}
                />
                <Metric
                  href={`${base}/members?filter=dues`}
                  label="With dues"
                  value={<CountUp value={data.counts.withDues} />}
                  tone={data.counts.withDues ? "warning" : undefined}
                  icon={<PiCurrencyInrDuotone />}
                />
              </div>
            </div>

            {isOwner && data.collectionToday && (
              <section
                className="card card--pad"
                style={{ display: "flex", flexDirection: "column", gap: 14 }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "baseline",
                  }}
                >
                  <span className="section__title">Collected today</span>
                  <span className="muted" style={{ fontSize: 13 }}>
                    This month {formatRupees(data.collectionMonthPaise ?? 0)}
                  </span>
                </div>
                <span className="stat__value">
                  {formatRupees(data.collectionToday.totalPaise)}
                </span>
                <div className="mode-bars">
                  {(Object.keys(MODE_LABEL) as (keyof typeof MODE_LABEL)[]).map(
                    (m) => {
                      const amount = data.collectionToday!.byMode[m];
                      const share = data.collectionToday!.totalPaise
                        ? amount / data.collectionToday!.totalPaise
                        : 0;
                      return (
                        <div key={m} className="mode-bar">
                          <span className="mode-bar__label">
                            {MODE_LABEL[m]}
                          </span>
                          <span className="mode-bar__track">
                            <span
                              className="mode-bar__fill"
                              style={{ width: `${Math.round(share * 100)}%` }}
                            />
                          </span>
                          <span className="mode-bar__value tabular">
                            {formatRupees(amount)}
                          </span>
                        </div>
                      );
                    },
                  )}
                </div>
                {data.collectionToday.byStaff.length > 0 && (
                  <>
                    <hr className="divider" />
                    <dl className="kv">
                      {data.collectionToday.byStaff.map((s) => (
                        <div key={s.name} style={{ display: "contents" }}>
                          <dt>{s.name}</dt>
                          <dd className="tabular">
                            {formatRupees(s.totalPaise)} · {s.count}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </>
                )}
              </section>
            )}
          </div>
        )
      )}
      {plan.access === "ACTIVE" && <PlanLine validTill={plan.validTill} />}
    </div>
  );
}
