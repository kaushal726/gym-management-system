/* Wide-screen view of the member list: who, their batch, the one thing to know about their membership now, when it ends, and
 * what they owe. Same words as the phone rows, so both screens read alike. */
import type { MemberListItem } from "../../../../shared/api.ts";
import { formatRupees } from "../../../../shared/money.ts";
import { formatMobile } from "../../../../shared/phone.ts";
import { BATCH_LABEL } from "../../../../shared/constants.ts";
import { formatDate } from "../../lib/format.ts";
import type { LetterGroup } from "../../lib/letterGroups.ts";
import { navigate } from "../../lib/router.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { Avatar } from "../../components/ui/Feedback.tsx";
import { memberFact } from "./memberFact.ts";

type PaymentAction = (member: MemberListItem) => void;

function MemberTableRow({ m, base, onPay }: { onPay?: PaymentAction; m: MemberListItem; base: string }) {
  const href = `${base}/members/${m.id}`;
  const fact = memberFact(m);
  return (
    <tr onClick={() => navigate(href)} tabIndex={0} onKeyDown={(e) => e.target === e.currentTarget && e.key === "Enter" && navigate(href)} aria-label={`Open ${m.name}`}>
      <td>
        <span className="mtable__who">
          <Avatar name={m.name} src={m.pictureUrl} size={36} />
          <span className="mtable__name">
            <strong>{m.name}</strong>
            <span className="tabular">{formatMobile(m.phone)}</span>
          </span>
        </span>
      </td>
      <td className="muted">{m.batch ? BATCH_LABEL[m.batch] : "—"}</td>
      <td>
        <span className="mrow__fact" data-tone={fact.tone}>
          {fact.text}
        </span>
      </td>
      <td className="muted nowrap">{m.endDate ? formatDate(m.endDate) : "—"}</td>
      <td className="num tabular">{m.duePaise ? <strong className="mtable__due">{formatRupees(m.duePaise)}</strong> : <span className="muted">—</span>}</td>
      {onPay && (
        <td className="num">
          {m.duePaise > 0 && (
            <Button size="sm" variant="primary" aria-label={`Take payment for ${m.name}`} onClick={(event) => {
              event.stopPropagation();
              onPay(m);
            }}>Take payment</Button>
          )}
        </td>
      )}
    </tr>
  );
}

/** With `groups` the rows come under A to Z letter headings, in that order; otherwise `items` in the order given. */
export function MembersTable({ items, groups, base, onPay }: { onPay?: PaymentAction; items: MemberListItem[]; groups?: LetterGroup<MemberListItem>[]; base: string }) {
  return (
    <table className="table table--rows mtable">
      <thead>
        <tr>
          <th>Member</th>
          <th>Batch</th>
          <th>Membership</th>
          <th>Ends</th>
          <th className="num">Dues</th>
          {onPay && <th className="num">Action</th>}
        </tr>
      </thead>
      {groups ? (
        groups.map((g) => (
          <tbody key={g.letter}>
            <tr className="table__letter" data-letter-group={g.letter}>
              <th colSpan={onPay ? 6 : 5} scope="colgroup">
                {g.letter}
              </th>
            </tr>
            {g.items.map((m) => (
              <MemberTableRow key={m.id} m={m} base={base} onPay={onPay} />
            ))}
          </tbody>
        ))
      ) : (
        <tbody>
          {items.map((m) => (
            <MemberTableRow key={m.id} m={m} base={base} onPay={onPay} />
          ))}
        </tbody>
      )}
    </table>
  );
}
