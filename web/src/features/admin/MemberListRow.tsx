/* One member in the Members list, kept to two lines so many fit on a phone: the name, and the one thing to know about them now.
 * Money owed sits on the right, because it is what the desk acts on. Everything else is on the member's own page. */
import type { MemberListItem } from "../../../../shared/api.ts";
import { formatRupees } from "../../../../shared/money.ts";
import { Link } from "../../lib/router.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { Avatar } from "../../components/ui/Feedback.tsx";
import { memberFact } from "./memberFact.ts";

export function MemberListRow({ member, href, onPay }: { member: MemberListItem; onPay?: (member: MemberListItem) => void; href: string }) {
  const fact = memberFact(member);
  const link = (
    <Link href={href} className="mrow">
      <Avatar name={member.name} src={member.pictureUrl} size={40} />
      <span className="mrow__body">
        <span className="mrow__name">{member.name}</span>
        <span className="mrow__fact" data-tone={fact.tone}>
          {fact.text}
        </span>
      </span>
      {member.duePaise > 0 && (
        <span className="mrow__due">
          <strong>{formatRupees(member.duePaise)}</strong>
          <span>due</span>
        </span>
      )}
    </Link>
  );
  if (!onPay || member.duePaise <= 0) return link;
  return (
    <div className="dues-row">
      {link}
      <Button size="sm" variant="primary" aria-label={`Take payment for ${member.name}`} onClick={() => onPay(member)}>
        Take payment
      </Button>
    </div>
  );
}
