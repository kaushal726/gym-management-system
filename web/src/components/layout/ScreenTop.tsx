/* The top of a phone screen. No bar and no logo: the gym's name centred in the display font, the day and date under it on the left.
 * It scrolls away with the page. Desktop with a sidebar hides it, since the sidebar already names the gym. */
import type { ReactNode } from "react";
import { formatDayDate } from "../../lib/format.ts";

interface Props {
  name: string;
  /** Small tag on the right of the date line, e.g. who is looking. */
  aside?: ReactNode;
  /** Show on desktop too (screens with no sidebar). */
  always?: boolean;
}

export function ScreenTop({ name, aside, always = false }: Props) {
  return (
    <header className={always ? "screen-top screen-top--always" : "screen-top"}>
      <h2 className="screen-top__name">{name}</h2>
      <div className="screen-top__row">
        <span className="screen-top__date">{formatDayDate()}</span>
        {aside}
      </div>
    </header>
  );
}
