/* One member on the Follow-ups list: who, why (one tag), and the three things to do about it. The buttons use the same colours
 * as the member's page (WhatsApp green, Call blue, Done violet), so they look alike everywhere. */
import { PiCheckBold, PiPhoneBold, PiWhatsappLogoBold } from "react-icons/pi";
import type { Followup } from "../../../../shared/api.ts";
import {
  callLink,
  formatMobile,
  whatsappLink,
} from "../../../../shared/phone.ts";
import { formatDateTime, formatDayMonth } from "../../lib/format.ts";
import { Link } from "../../lib/router.tsx";
import { Avatar, Badge } from "../../components/ui/Feedback.tsx";

type Tone = "warning" | "danger" | "accent" | "neutral";

const TYPE_TONE: Record<Followup["type"], Tone> = {
  EXPIRY_M5: "accent",
  EXPIRY_M1: "warning",
  EXPIRY_0: "warning",
  EXPIRED_P3: "danger",
  RENEW_P7: "danger",
  RENEW_P15: "danger",
  DUES: "warning",
  NO_SHOW: "neutral",
  LEAD: "neutral",
};

interface Props {
  followup: Followup;
  memberHref: string;
  /** To do shows the three buttons; Done shows who contacted the member and when. */
  open: boolean;
  busy: boolean;
  onDone: () => void;
}

export function FollowupRow({
  followup: f,
  memberHref,
  open,
  busy,
  onDone,
}: Props) {
  return (
    <div className="fu">
      <div className="fu__who">
        <Avatar name={f.member.name} size={40} />
        <div className="fu__text">
          <Link href={memberHref} className="fu__name">
            {f.member.name}
          </Link>
          <span className="fu__sub">{formatMobile(f.member.phone)}</span>
        </div>
        <span className="fu__date">{formatDayMonth(f.forDate)}</span>
      </div>
      <div className="fu__tags">
        <Badge tone={TYPE_TONE[f.type]}>{f.label}</Badge>
        {f.pushFailed && open && (
          <Badge tone="danger">No app notification · call</Badge>
        )}
      </div>
      {open ? (
        <div className="fu__actions">
          <a
            className="fu__act tone-whatsapp"
            href={whatsappLink(f.member.phone, f.message)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <PiWhatsappLogoBold aria-hidden />
            WhatsApp
          </a>
          <a className="fu__act tone-call" href={callLink(f.member.phone)}>
            <PiPhoneBold aria-hidden />
            Call
          </a>
          <button
            type="button"
            className="fu__act tone-done"
            onClick={onDone}
            disabled={busy}
            aria-busy={busy || undefined}
            aria-label={`Mark ${f.member.name} as contacted`}
          >
            {busy ? (
              <span className="spinner" aria-hidden />
            ) : (
              <PiCheckBold aria-hidden />
            )}
            Done
          </button>
        </div>
      ) : (
        f.contactedAt && (
          <p className="fu__note">
            Contacted {formatDateTime(f.contactedAt)}
            {f.contactedByName ? ` by ${f.contactedByName}` : ""}
            {f.note ? ` · ${f.note}` : ""}
          </p>
        )
      )}
    </div>
  );
}
