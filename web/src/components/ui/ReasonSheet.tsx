/* Confirms an action that may carry a reason (void, cancel, reject, archive). The reason is optional; common ones can be tapped. */
import { useState, type ReactNode } from "react";
import { errorMessage } from "../../lib/api.ts";
import { Button } from "./Button.tsx";
import type { ReasonKind } from "../../../../shared/reasonSuggestions.ts";
import { ReasonField } from "./ReasonField.tsx";
import { Notice } from "./Feedback.tsx";
import { Sheet } from "./Sheet.tsx";

interface ReasonSheetProps {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel: string;
  danger?: boolean;
  kind: ReasonKind;
  children?: ReactNode;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
}

export function ReasonSheet({ open, title, description, confirmLabel, danger, kind, children, onClose, onConfirm }: ReasonSheetProps) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const close = () => {
    setReason("");
    setError(null);
    onClose();
  };
  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm(reason.trim());
      setReason("");
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet
      open={open}
      title={title}
      description={description}
      onClose={close}
      footer={
        <>
          <Button onClick={close}>Back</Button>
          <Button variant={danger ? "danger" : "primary"} loading={busy} onClick={submit}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="form-grid">
        {children}
        <ReasonField kind={kind} value={reason} onChange={setReason} hint="Saved in the audit log." />
        {error && <Notice tone="danger">{error}</Notice>}
      </div>
    </Sheet>
  );
}
