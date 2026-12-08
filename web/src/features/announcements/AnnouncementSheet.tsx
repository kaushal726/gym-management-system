/* The notice the platform admin sent to this person's group (gym owners, or the CTO). It opens as a bottom sheet when the app opens and
 * keeps coming back until they tap OK. Put it once on a screen of the group that should see it. */
import { useState } from "react";
import type { Announcement } from "../../../../shared/announcements.ts";
import { api } from "../../lib/api.ts";
import { useApi } from "../../lib/useApi.ts";
import { Button } from "../../components/ui/Button.tsx";
import { Sheet } from "../../components/ui/Sheet.tsx";
import { NoticeView } from "./NoticeView.tsx";

export function AnnouncementSheet() {
  const next = useApi<{ announcement: Announcement | null }>("/announcements/next");
  const [closed, setClosed] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const notice = next.data?.announcement ?? null;
  if (!notice) return null;

  const ok = async () => {
    setBusy(true);
    try {
      await api.post(`/announcements/${notice.id}/seen`, {});
    } catch {
      // The notice simply shows again next time; the failure is already reported as a message.
    } finally {
      setBusy(false);
      setClosed(notice.id);
      next.reload();
    }
  };

  return (
    <Sheet
      open={closed !== notice.id}
      title={notice.title}
      bare={notice.design !== null}
      onClose={() => setClosed(notice.id)}
      footer={
        <Button variant="primary" loading={busy} onClick={() => void ok()}>
          OK
        </Button>
      }
    >
      <NoticeView notice={notice} />
    </Sheet>
  );
}
