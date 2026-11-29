/* A number that counts up from 0 when it first appears (dashboard stats). Plain text for reduced motion. */
import { useEffect, useRef, useState } from "react";

const DURATION_MS = 700;

function reducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function CountUp({ value, format = (n) => String(n) }: { value: number; format?: (n: number) => string }) {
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
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(begin + (value - begin) * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
      else from.current = value;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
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
