/* A card whose body stays folded until its title row is tapped, so a long page of cards is short on a phone.
 * The row shows the title and, under it, a one-line summary of what is inside. */
import { useEffect, useId, useState, type ReactNode } from "react";
import { PiCaretDownBold } from "react-icons/pi";

/** Same width as the layout's desktop breakpoint (the sidebar appears). */
const WIDE_QUERY = "(min-width: 1024px)";

function isWide(): boolean {
  return typeof window !== "undefined" && window.matchMedia(WIDE_QUERY).matches;
}

interface Props {
  title: string;
  /** One quiet line under the title, visible while the card is folded. */
  summary?: ReactNode;
  /** Starts open, on every screen. */
  defaultOpen?: boolean;
  /** Starts open on a wide screen (where there is room) and folded on a phone. */
  openOnWide?: boolean;
  /** Opens the card when it turns true (a field inside has an error to show). It never folds it again by itself. */
  forceOpen?: boolean;
  /** Extra class on the body, for how its content is laid out. */
  bodyClassName?: string;
  children: ReactNode;
}

export function CollapseCard({ title, summary, defaultOpen = false, openOnWide = false, forceOpen = false, bodyClassName, children }: Props) {
  const [open, setOpen] = useState(() => defaultOpen || (openOnWide && isWide()));
  useEffect(() => {
    if (forceOpen) setOpen(true);
  }, [forceOpen]);
  const bodyId = useId();
  return (
    <section className="card collapse" data-open={open}>
      <h2 className="collapse__heading">
        <button type="button" className="collapse__head" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen(!open)}>
          <span className="collapse__text">
            <span className="collapse__title">{title}</span>
            {summary != null && <span className="collapse__summary">{summary}</span>}
          </span>
          <PiCaretDownBold className="collapse__caret" aria-hidden />
        </button>
      </h2>
      {open && (
        <div id={bodyId} className={bodyClassName ? `collapse__body ${bodyClassName}` : "collapse__body"}>
          {children}
        </div>
      )}
    </section>
  );
}
