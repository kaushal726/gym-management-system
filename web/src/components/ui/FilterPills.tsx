/* A row of pills to pick one of a few filters in a single tap. On a phone it scrolls sideways and keeps the chosen pill in view;
 * on a wide screen it wraps. Each pill can carry a count. */
import { useEffect, useRef } from "react";

export interface PillOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

const MAX_SHOWN_COUNT = 99;

export function FilterPills<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: readonly PillOption<T>[]; label: string }) {
  const row = useRef<HTMLDivElement>(null);
  const lastValue = useRef<T | null>(null);
  // The counts change the pills' widths when they arrive, so the row is centred again then.
  const widths = options.map((o) => `${o.value}:${o.count ?? ""}`).join(",");

  // Bring the chosen pill to the middle of the row. Only the row moves, never the page. It glides when the person picks another
  // pill, and jumps (no animation) when the page opens or the counts arrive.
  useEffect(() => {
    const el = row.current;
    const chosen = el?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!el || !chosen) return;
    const picked = lastValue.current !== null && lastValue.current !== value;
    lastValue.current = value;
    el.scrollTo({ left: chosen.offsetLeft - (el.clientWidth - chosen.offsetWidth) / 2, behavior: picked ? "smooth" : "auto" });
  }, [value, widths]);

  return (
    <div ref={row} className="chips pills" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" className="chip" aria-pressed={value === o.value} data-empty={o.count === 0 ? "true" : undefined} onClick={() => onChange(o.value)}>
          {o.label}
          {o.count !== undefined && <span className="chip__count">{o.count > MAX_SHOWN_COUNT ? `${MAX_SHOWN_COUNT}+` : o.count}</span>}
        </button>
      ))}
    </div>
  );
}
