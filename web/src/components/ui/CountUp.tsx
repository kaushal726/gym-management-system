/* A number that counts up from 0 when it first appears (dashboard stats). Plain text for reduced motion. */
import { useEffect, useRef, useState } from "react";
import { countUpValue } from "../../lib/countUp.ts";

const DURATION_MS = 700;

function reducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** `step` is the unit the number counts in on the way up: pass 100 for paise so only whole rupees are shown while it counts. */
export function CountUp({ value, format = (n) => String(n), step = 1 }: { value: number; format?: (n: number) => string; step?: number }) {
  // Starts at 0 when it will count, so the final number never flashes before the count begins.
  const [shown, setShown] = useState(() => (reducedMotion() ? value : 0));
  const from = useRef(0);
  useEffect(() => {
    if (reducedMotion() || value === 0) {
      setShown(value);
      from.current = value;
      return;
    }
    const start = performance.now();
    const begin = from.current;
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / DURATION_MS);
      setShown(countUpValue({ from: begin, to: value, progress: t, step }));
      if (t < 1) frame = requestAnimationFrame(tick);
      else from.current = value;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, step]);
  // The final number is laid out invisibly underneath, so the space is the same from the first frame and nothing around it moves.
  return (
    <span className="count-up tabular">
      <span className="count-up__space" aria-hidden>
        {format(value)}
      </span>
      <span className="count-up__live">{format(shown)}</span>
    </span>
  );
}
