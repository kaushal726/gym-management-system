/* Scroll reveal, as on the GymDesk sales page: every [data-reveal] inside the root fades and rises in once it scrolls into
 * view. Elements stay visible when the browser has no IntersectionObserver; reduced motion is handled in the CSS. */
import { useEffect, type RefObject } from "react";

const SHOWN = "is-in";

export function useReveal(root: RefObject<HTMLElement | null>, deps: readonly unknown[]): void {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const targets = Array.from(el.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-in)"));
    if (!("IntersectionObserver" in window)) {
      targets.forEach((t) => t.classList.add(SHOWN));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add(SHOWN);
          io.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.15 },
    );
    targets.forEach((t) => io.observe(t));
    return () => io.disconnect();
  }, deps);
}

/** True while the element is on screen; used to show the sticky join bar once the hero has scrolled away. */
export function observeVisible(el: Element, onChange: (visible: boolean) => void): () => void {
  if (!("IntersectionObserver" in window)) return () => {};
  const io = new IntersectionObserver(([entry]) => onChange(entry.isIntersecting), { threshold: 0 });
  io.observe(el);
  return () => io.disconnect();
}
