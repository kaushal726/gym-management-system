/* Send one push notification to every gym owner and the core team. It first shows how many people would get it, and only
 * sends after a second tap. */
import { useEffect, useState } from "react";
import { PiBellRingingBold } from "react-icons/pi";
import { api, errorMessage, announceError } from "../../lib/api.ts";
import { Button } from "../../components/ui/Button.tsx";
import { TextAreaField, TextField } from "../../components/ui/Field.tsx";
import { Notice } from "../../components/ui/Feedback.tsx";
import { Sheet } from "../../components/ui/Sheet.tsx";
import { useToast } from "../../components/ui/Toast.tsx";

const TITLE_MAX = 60;
const BODY_MAX = 160;

interface Audience {
  people: number;
  withDevices: number;
  reached?: number;
}

export function AnnounceSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState<Audience | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTitle("");
    setBody("");
    setAudience(null);
  }, [open]);

  const ready = title.trim().length > 0 && body.trim().length > 0;
  const call = async (send: boolean) => {
    if (!ready) {
      announceError("Please write a title and a message.");
      return;
    }
    setBusy(true);
    try {
      const result = await api.post<Audience>("/platform/announce", { title, body, send });
      if (!send) return setAudience(result);
      toast(`Sent to ${result.reached ?? 0} people`);
      onClose();
    } catch (err) {
      announceError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet
      open={open}
      title="Send a notification"
      description="Goes to every gym owner and the core team."
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          {audience ? (
            <Button variant="primary" icon={<PiBellRingingBold />} loading={busy} disabled={audience.withDevices === 0} onClick={() => void call(true)}>
              Send to {audience.withDevices}
            </Button>
          ) : (
            <Button variant="primary" loading={busy} onClick={() => void call(false)}>
              Check who gets it
            </Button>
          )}
        </>
      }
    >
      <div className="form-grid">
        <TextField label="Title" value={title} maxLength={TITLE_MAX} onChange={(e) => { setTitle(e.target.value); setAudience(null); }} />
        <TextAreaField label="Message" rows={3} value={body} maxLength={BODY_MAX} onChange={(e) => { setBody(e.target.value); setAudience(null); }} />
        {audience && (
          <Notice tone="info">
            {audience.people} people in all. {audience.withDevices} have notifications on and will get this. It cannot be taken back once sent.
          </Notice>
        )}
      </div>
    </Sheet>
  );
}
