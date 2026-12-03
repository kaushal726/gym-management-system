/* A thin A to Z bar on the right edge, like a phone's contacts: tap a letter, or slide a finger along the bar, to jump the list.
 * Letters with no names are dimmed; landing on one jumps to the nearest letter that has names. While the finger is down a
 * big bubble shows the letter, so it can be read under the thumb. */
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { INDEX_LETTERS, nearestLetter } from "../../lib/letterGroups.ts";

/** `topAt` gives where the bar should start on screen (in px from the top); it is asked again on every scroll and resize, so the
 * bar can start beside the list and then stay just under a sticky top bar. */
export function LetterRail({ available, onJump, label, topAt }: { available: ReadonlySet<string>; onJump: (letter: string) => void; label: string; topAt: () => number }) {
  const nav = useRef<HTMLElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const topAtRef = useRef(topAt);
  topAtRef.current = topAt;

  useEffect(() => {
    let frame = 0;
    const place = () => {
      frame = 0;
      nav.current?.style.setProperty("--rail-top", `${Math.round(topAtRef.current())}px`);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(place);
    };
    place();
    // Capture: the page scrolls inside its own container, not the window.
    window.addEventListener("scroll", schedule, { capture: true, passive: true });
    window.addEventListener("resize", schedule);
    // The page slides in when it opens, so where the list starts is only right once that animation ends.
    window.addEventListener("animationend", schedule, { capture: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule, { capture: true });
      window.removeEventListener("resize", schedule);
      window.removeEventListener("animationend", schedule, { capture: true });
    };
  }, []);
  const last = useRef<string | null>(null);
  const [touching, setTouching] = useState<{ letter: string; y: number } | null>(null);

  const jump = (wanted: string, y: number | null) => {
    const letter = nearestLetter(wanted, available);
    if (!letter) return;
    if (y != null) setTouching({ letter, y });
    if (letter === last.current) return;
    last.current = letter;
    onJump(letter);
  };

  const letterAt = (clientY: number): { letter: string; y: number } | null => {
    const box = rail.current?.getBoundingClientRect();
    if (!box || box.height === 0) return null;
    const y = Math.min(Math.max(clientY - box.top, 0), box.height - 1);
    return { letter: INDEX_LETTERS[Math.floor((y / box.height) * INDEX_LETTERS.length)], y };
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    last.current = null;
    const at = letterAt(e.clientY);
    if (at) jump(at.letter, at.y);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const at = letterAt(e.clientY);
    if (at) jump(at.letter, at.y);
  };
  const release = () => {
    setTouching(null);
    last.current = null;
  };

  return (
    <nav ref={nav} className="letter-rail" aria-label={label}>
      <div ref={rail} className="letter-rail__track" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={release} onPointerCancel={release}>
        {INDEX_LETTERS.map((l) => (
          <button
            key={l}
            type="button"
            className="letter-rail__letter"
            data-empty={available.has(l) ? undefined : true}
            data-active={touching?.letter === l || undefined}
            aria-label={`Jump to ${l === "#" ? "other names" : l}`}
            onClick={() => {
              // Keyboard use; a tap already jumped on pointer down, and jumping again to the same place is harmless.
              last.current = null;
              jump(l, null);
            }}
            tabIndex={available.has(l) ? 0 : -1}
          >
            {l}
          </button>
        ))}
      </div>
      {touching && (
        <span className="letter-rail__bubble" style={{ top: touching.y }} aria-hidden>
          {touching.letter}
        </span>
      )}
    </nav>
  );
}
