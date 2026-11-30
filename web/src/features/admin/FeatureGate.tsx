/* Shows its page only when the gym's GymDesk tier includes the feature; otherwise a sad cat says which plan has it. */
import type { ReactNode } from "react";
import { PiLockSimpleBold } from "react-icons/pi";
import { FEATURE_LABEL, TIER_SPECS, lowestTierWith, type TierFeature } from "../../../../shared/tiers.ts";
import { Illustration } from "../../components/ui/Illustration.tsx";
import { useAdmin } from "./AdminShell.tsx";

/** The cheapest plan that has the feature, as a name. */
export function lowestPlanLabel(feature: TierFeature): string {
  return TIER_SPECS[lowestTierWith(feature)].label;
}

/** The full-page screen for a locked page: a sad cat, the feature, and where it comes from. */
export function UpgradeState({ feature }: { feature: TierFeature }) {
  return (
    <div className="page">
      <section className="upgrade enter" aria-label="Not in your plan">
        <div className="upgrade__art">
          <Illustration kind="sad" size={176} />
        </div>
        <h3>Not in your plan yet</h3>
        <span className="upgrade__feature">
          <PiLockSimpleBold aria-hidden />
          {FEATURE_LABEL[feature]}
        </span>
        <p className="upgrade__plan">
          Comes with <b>{lowestPlanLabel(feature)}</b> and above
        </p>
        <p className="upgrade__contact">To upgrade, please contact GymDesk.</p>
      </section>
    </div>
  );
}

/** The same message as a small card, for a locked setting inside a page. */
export function UpgradeNote({ feature }: { feature: TierFeature }) {
  return (
    <div className="upgrade upgrade--compact" role="note">
      <div className="upgrade__art">
        <Illustration kind="sad" size={84} />
      </div>
      <div className="upgrade__text">
        <span className="upgrade__feature">
          <PiLockSimpleBold aria-hidden />
          {FEATURE_LABEL[feature]}
        </span>
        <p className="upgrade__plan">
          Comes with <b>{lowestPlanLabel(feature)}</b> and above
        </p>
        <p className="upgrade__contact">To upgrade, please contact GymDesk.</p>
      </div>
    </div>
  );
}

export function FeatureGate({ feature, children }: { feature: TierFeature; children: ReactNode }) {
  const { gym } = useAdmin();
  return gym.plan.features[feature] ? <>{children}</> : <UpgradeState feature={feature} />;
}
