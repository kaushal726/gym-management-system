/* Follow-ups: every reminder the cron made, as a call list. One tap opens WhatsApp with the message written. */
import { useState } from "react";
import { PiPhoneCallDuotone } from "react-icons/pi";
import type { Followup } from "../../../../shared/api.ts";
import { api, errorMessage } from "../../lib/api.ts";
import { useApi } from "../../lib/useApi.ts";
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
} from "../../components/ui/Feedback.tsx";
import { useToast } from "../../components/ui/Toast.tsx";
import { Tabs } from "../../components/ui/Tabs.tsx";
import { useAdmin } from "./AdminShell.tsx";
import { FollowupRow } from "./FollowupRow.tsx";

type View = "open" | "done";

export function FollowupsPage() {
  const { gymId, base, reloadFollowups } = useAdmin();
  const toast = useToast();
  const [view, setView] = useState<View>("open");
  const [busyId, setBusyId] = useState<string | null>(null);
  const { data, error, loading, reload } = useApi<{ items: Followup[] }>(
    `/gyms/${gymId}/followups?view=${view}`,
  );

  const markDone = async (f: Followup) => {
    setBusyId(f.id);
    try {
      await api.post(`/gyms/${gymId}/followups/${f.id}/contacted`, {
        note: null,
      });
      toast(`${f.member.name.split(" ")[0]} marked as contacted`);
      reloadFollowups();
      reload();
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Follow-ups</h1>
          <p>
            Renewals, dues and leads to call or WhatsApp. New ones come in every
            morning.
          </p>
        </div>
      </div>
      <div className="card">
        <div className="card__bar">
          <Tabs
            label="Show"
            value={view}
            onChange={setView}
            options={[
              { value: "open", label: "To do" },
              { value: "done", label: "Done" },
            ]}
          />
        </div>
        {error && !data ? (
          <ErrorState message={error.message} onRetry={reload} />
        ) : loading && !data ? (
          <ListSkeleton rows={5} />
        ) : data && data.items.length === 0 ? (
          <EmptyState
            icon={<PiPhoneCallDuotone />}
            art={view === "open" ? "happy" : undefined}
            title={view === "open" ? "All caught up" : "Nothing here yet"}
            text={
              view === "open"
                ? "Reminders for expiring plans, dues and leads appear here each morning."
                : undefined
            }
          />
        ) : (
          <div className="list">
            {data?.items.map((f) => (
              <FollowupRow
                key={f.id}
                followup={f}
                memberHref={`${base}/members/${f.member.id}`}
                open={view === "open"}
                busy={busyId === f.id}
                onDone={() => void markDone(f)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
