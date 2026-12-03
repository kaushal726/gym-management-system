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

/**
 * Calls back with true while any of the elements takes up a real part of the screen (a sliver at the edge doesn't count).
 * The sticky join bar uses it to step aside wherever a section shows its own join or call button.
 */
export function observeAnyVisible(elements: Element[], onChange: (visible: boolean) => void): () => void {
  if (elements.length === 0 || !("IntersectionObserver" in window)) return () => {};
  const shown = new Set<Element>();
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) shown.add(entry.target);
        else shown.delete(entry.target);
      }
      onChange(shown.size > 0);
    },
    { rootMargin: "-15% 0px -15% 0px", threshold: 0 },
  );
  elements.forEach((el) => io.observe(el));
  return () => io.disconnect();
}
