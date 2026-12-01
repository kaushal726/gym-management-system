/* Settings: the gym's GymDesk plan, how much of its member and staff limits are used, and what it includes. */
import { PiCheckBold, PiLockSimpleBold } from "react-icons/pi";
import { FEATURE_LABEL, TIER_FEATURES } from "../../../../shared/tiers.ts";
import { Badge } from "../../components/ui/Feedback.tsx";
import { CollapseCard } from "../../components/ui/CollapseCard.tsx";
import { lowestPlanLabel } from "./FeatureGate.tsx";
import { useAdmin } from "./AdminShell.tsx";

function Usage({ label, used, limit }: { label: string; used: number; limit: number | null }) {
  if (limit === 0) {
    return (
      <>
        <dt>{label}</dt>
        <dd>None in this plan</dd>
      </>
    );
  }
  const full = limit != null && used >= limit;
  return (
    <>
      <dt>{label}</dt>
      <dd>
        {used}
        {limit != null ? ` of ${limit}` : " (no limit)"}
        {full && (
          <>
            {" "}
            <Badge tone="warning">Limit reached</Badge>
          </>
        )}
      </dd>
    </>
  );
}

export function PlanUsageCard() {
  const { gym } = useAdmin();
  const { plan } = gym;
  return (
    <CollapseCard title="Your GymDesk plan" summary={`${plan.label} · ${plan.members} of ${plan.memberLimit} members`} openOnWide>
      <dl className="kv">
        <dt>Plan</dt>
        <dd>{plan.label}</dd>
        <Usage label="Members" used={plan.members} limit={plan.memberLimit} />
        <Usage label="Staff (besides you)" used={plan.staff} limit={plan.staffLimit} />
      </dl>
      <ul style={{ display: "flex", flexDirection: "column", gap: 8, margin: 0, padding: 0, listStyle: "none" }}>
        {TIER_FEATURES.map((f) => (
          <li key={f} style={{ display: "flex", alignItems: "flex-start", gap: 10 }} className={plan.features[f] ? undefined : "muted"}>
            <span style={{ display: "inline-flex", flex: "none", paddingTop: 2 }}>{plan.features[f] ? <PiCheckBold aria-hidden /> : <PiLockSimpleBold aria-hidden />}</span>
            <span>
              {FEATURE_LABEL[f]}
              {!plan.features[f] && <span style={{ fontSize: 13 }}> · from {lowestPlanLabel(f)}</span>}
            </span>
          </li>
        ))}
      </ul>
    </CollapseCard>
  );
}
