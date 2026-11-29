/* "Back to ..." as a real control: a small square-cornered button with an arrow, never bare text on the page.
 * On a phone the floating top bar has its own back button, so this one is for desktop only. */
import { PiArrowLeftBold } from "react-icons/pi";
import { Link } from "../../lib/router.tsx";

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="back-link back-link--desktop">
      <PiArrowLeftBold aria-hidden />
      {label}
    </Link>
  );
}
