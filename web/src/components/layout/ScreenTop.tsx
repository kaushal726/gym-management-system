/* The top of a phone screen: a floating bar that stays at the top while the page scrolls. On the left the back button (on a detail
 * page), then the gym's name with the day and date under it, and on the right the bell with the open follow-ups.
 * Desktop with a sidebar hides it: the sidebar already names the gym and has the follow-ups count. */
import type { ReactNode } from "react";
import { PiArrowLeftBold, PiBellBold, PiBellRingingBold } from "react-icons/pi";
import { formatDayDate } from "../../lib/format.ts";
import { Link } from "../../lib/router.tsx";

interface Props {
  name: string;
  /** Small tag after the date, e.g. who is looking. */
  aside?: ReactNode;
  /** The page one level up, shown as a square back button. */
  back?: { href: string; label: string };
  /** The bell: where it goes and how many are open. With some open, the whole button turns red and shows the count inside it. */
  bell?: { href: string; count: number };
  /** Show on desktop too (screens with no sidebar). */
  always?: boolean;
}

export function ScreenTop({ name, aside, back, bell, always = false }: Props) {
  return (
    <header className={always ? "screen-top screen-top--always" : "screen-top"}>
      <div className={back ? "screen-top__bar screen-top__bar--back" : "screen-top__bar"}>
        {back && (
          <Link href={back.href} className="screen-top__button" aria-label={`Back to ${back.label}`}>
            <PiArrowLeftBold aria-hidden />
          </Link>
        )}
        <div className="screen-top__text">
          <h2 className="screen-top__name">{name}</h2>
          <span className="screen-top__date">
            {formatDayDate()}
            {aside}
          </span>
        </div>
        {bell && (
          <Link
            href={bell.href}
            className={bell.count > 0 ? "screen-top__button screen-top__button--alert" : "screen-top__button"}
            aria-label={bell.count > 0 ? `Follow-ups, ${bell.count} open` : "Follow-ups"}
          >
            {bell.count > 0 ? <PiBellRingingBold aria-hidden /> : <PiBellBold aria-hidden />}
            {bell.count > 0 && <span className="screen-top__count">{bell.count > 99 ? "99+" : bell.count}</span>}
          </Link>
        )}
      </div>
    </header>
  );
}
