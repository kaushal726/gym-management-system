/* A row of slides you swipe sideways, with arrows, dots and an "02 / 06" counter. It is plain scroll-snap underneath, so it
 * works with a finger, a trackpad and a mouse. With `focus`, the slide in the middle is full size and the others shrink and
 * dim. With `gridOnWide`, a laptop sees all the slides as a grid instead. */
import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { PiArrowLeftBold, PiArrowRightBold } from "react-icons/pi";

export function Swiper({ label, children, focus = false, gridOnWide = false, className }: { label: string; children: ReactNode; focus?: boolean; gridOnWide?: boolean; className?: string }) {
  const slides = Children.toArray(children);
  const track = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);

  /** Which slide is nearest the middle, and (for `focus`) how far each one is from it, 0 in the middle to 1 a slide away. */
  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const middle = el.scrollLeft + el.clientWidth / 2;
    let nearest = 0;
    let best = Infinity;
    Array.from(el.children).forEach((child, i) => {
      const slide = child as HTMLElement;
      const center = slide.offsetLeft + slide.offsetWidth / 2;
      const distance = Math.abs(center - middle);
      if (distance < best) {
        best = distance;
        nearest = i;
      }
      if (focus) slide.style.setProperty("--d", String(Math.min(1, distance / Math.max(1, slide.offsetWidth))));
    });
    setActive(nearest);
  }, [focus]);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    measure();
    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [measure]);

  const go = (index: number) => {
    const el = track.current;
    const slide = el?.children[Math.max(0, Math.min(slides.length - 1, index))] as HTMLElement | undefined;
    if (!el || !slide) return;
    el.scrollTo({ left: slide.offsetLeft - (el.clientWidth - slide.offsetWidth) / 2, behavior: "smooth" });
  };

  const many = slides.length > 1;
  return (
    <div className={["gs-swiper", focus && "gs-swiper--focus", gridOnWide && "gs-swiper--grid", className].filter(Boolean).join(" ")} role="region" aria-roledescription="carousel" aria-label={label}>
      <ul className="gs-swiper__track" ref={track}>
        {slides.map((slide, i) => (
          <li key={i} className="gs-swiper__slide" data-active={i === active || undefined} aria-roledescription="slide" aria-label={`${i + 1} of ${slides.length}`}>
            {slide}
          </li>
        ))}
      </ul>
      {many && (
        <div className="gs-swiper__bar">
          <span className="gs-swiper__count" aria-hidden>
            <strong>{String(active + 1).padStart(2, "0")}</strong> / {String(slides.length).padStart(2, "0")}
          </span>
          <div className="gs-swiper__dots">
            {slides.map((_, i) => (
              <button key={i} type="button" className="gs-swiper__dot" aria-label={`Go to slide ${i + 1}`} aria-current={i === active || undefined} onClick={() => go(i)} />
            ))}
          </div>
          <div className="gs-swiper__arrows">
            <button type="button" className="gs-swiper__arrow" aria-label="Previous" onClick={() => go(active - 1)} disabled={active === 0}>
              <PiArrowLeftBold aria-hidden />
            </button>
            <button type="button" className="gs-swiper__arrow" aria-label="Next" onClick={() => go(active + 1)} disabled={active === slides.length - 1}>
              <PiArrowRightBold aria-hidden />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
