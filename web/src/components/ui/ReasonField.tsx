/* An optional "Reason" box with common reasons to tap underneath. Tapping one fills the box, tapping it again clears it, and
 * the person can still type their own. Used wherever the desk may explain why (discount, freeze, cancel, void, archive...). */
import { REASON_SUGGESTIONS, type ReasonKind } from "../../../../shared/reasonSuggestions.ts";
import { TextAreaField } from "./Field.tsx";

const REASON_MAX_LENGTH = 200;

export function ReasonField({ kind, value, onChange, label = "Reason", placeholder, error, rows = 2, hint }: { kind: ReasonKind; value: string; onChange: (v: string) => void; label?: string; placeholder?: string; error?: string; rows?: number; hint?: string }) {
  return (
    <div className="reason-field">
      <TextAreaField label={label} optional value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder ?? "Tap one below or write your own"} maxLength={REASON_MAX_LENGTH} rows={rows} error={error} hint={hint} />
      <div className="chips chips--wrap" role="group" aria-label="Common reasons">
        {REASON_SUGGESTIONS[kind].map((s) => (
          <button key={s} type="button" className="chip" aria-pressed={value === s} onClick={() => onChange(value === s ? "" : s)}>
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
