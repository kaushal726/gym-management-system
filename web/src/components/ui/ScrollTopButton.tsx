import { useEffect, useState, type RefObject } from "react";
import { PiArrowUpBold } from "react-icons/pi";

/** How far down the page has to be scrolled before the button appears. */
const SHOW_AFTER_PX = 400;

/** A round button that appears once the page is scrolled down and takes it back to the top. */
export function ScrollTopButton({ scroller }: { scroller: RefObject<HTMLElement | null> }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const update = () => setVisible(el.scrollTop > SHOW_AFTER_PX);
    update();
    el.addEventListener("scroll", update, { passive: true });
    return () => el.removeEventListener("scroll", update);
  }, [scroller]);

  if (!visible) return null;
  return (
    <button type="button" className="to-top" aria-label="Back to top" onClick={() => scroller.current?.scrollTo({ top: 0, behavior: "smooth" })}>
      <PiArrowUpBold aria-hidden />
      <span>Top</span>
    </button>
  );
}
