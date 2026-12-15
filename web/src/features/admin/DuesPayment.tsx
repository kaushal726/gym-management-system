import { useState } from "react";
import type { MemberDetail, MemberListItem } from "../../../../shared/api.ts";
import { formatRupees } from "../../../../shared/money.ts";
import { Button } from "../../components/ui/Button.tsx";
import { ErrorState, Skeleton } from "../../components/ui/Feedback.tsx";
import { Sheet } from "../../components/ui/Sheet.tsx";
import { formatDate } from "../../lib/format.ts";
import { useApi } from "../../lib/useApi.ts";
import { PaymentSheet } from "./PlanActionSheets.tsx";

interface Props {
  gymId: string;
  member: MemberListItem;
  onClose: () => void;
  onDone: (message: string) => void;
}

export function DuesPayment({ gymId, member, onClose, onDone }: Props) {
  const { data, error, reload } = useApi<MemberDetail>(`/gyms/${gymId}/members/${member.id}`);
  const [planId, setPlanId] = useState<string>();
  const unpaid = data?.subscriptions.filter((sub) => sub.duePaise > 0) ?? [];
  const selected = unpaid.length === 1 ? unpaid[0] : unpaid.find((sub) => sub.id === planId);
  if (selected) {
    return (
      <PaymentSheet open gymId={gymId} memberName={member.name} sub={selected} onClose={onClose} onDone={onDone} />
    );
  }

  const settled = !!data && unpaid.length === 0;
  const close = settled ? () => onDone("No outstanding dues") : onClose;
  return (
    <Sheet open title="Take payment" description={member.name} onClose={close}>
      {error ? (
        <ErrorState message={error.message} onRetry={reload} />
      ) : !data ? (
        <Skeleton height={80} />
      ) : settled ? (
        <div className="form-grid">
          <p>This member has no outstanding dues.</p>
          <Button onClick={close}>Refresh list</Button>
        </div>
      ) : (
        <div className="form-grid">
          <p>Choose a plan to collect against. Total due: <strong>{formatRupees(data.duesTotalPaise)}</strong></p>
          {unpaid.map((sub) => (
            <button key={sub.id} type="button" className="list-row" onClick={() => setPlanId(sub.id)}>
              <span className="list-row__main">
                <span className="list-row__title">{sub.planName}</span>
                <span className="list-row__sub">{formatDate(sub.startDate)} – {formatDate(sub.endDate)}</span>
              </span>
              <strong className="tabular">{formatRupees(sub.duePaise)}</strong>
            </button>
          ))}
        </div>
      )}
    </Sheet>
  );
}
