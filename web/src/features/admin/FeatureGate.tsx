/* Shows its page only when the gym's GymDesk tier includes the feature; otherwise says which tier has it. */
import type { ReactNode } from "react";
import { PiLockSimpleDuotone } from "react-icons/pi";
import { FEATURE_LABEL, TIER_SPECS, lowestTierWith, type TierFeature } from "../../../../shared/tiers.ts";
import { EmptyState } from "../../components/ui/Feedback.tsx";
import { useAdmin } from "./AdminShell.tsx";

/** The cheapest plan that has the feature, as a name. */
export function lowestPlanLabel(feature: TierFeature): string {
  return TIER_SPECS[lowestTierWith(feature)].label;
}

/** One line saying where a locked feature is available, for cards and notes. */
export function availableIn(feature: TierFeature): string {
  return `${FEATURE_LABEL[feature]}: included from the ${lowestPlanLabel(feature)} plan.`;
}

export function UpgradeState({ feature }: { feature: TierFeature }) {
  return (
    <div className="page">
      <EmptyState icon={<PiLockSimpleDuotone />} title="Not in your plan yet" text={`${availableIn(feature)} To upgrade, please contact GymDesk.`} />
    </div>
  );
}

export function FeatureGate({ feature, children }: { feature: TierFeature; children: ReactNode }) {
  const { gym } = useAdmin();
  return gym.plan.features[feature] ? <>{children}</> : <UpgradeState feature={feature} />;
}
