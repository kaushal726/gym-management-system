/* A small square action: the icon over its label. A row of these replaces long full-width buttons, and they sit left-aligned. */
import { Children, type CSSProperties, type ReactNode } from "react";
import { Link } from "../../lib/router.tsx";

type Tone = "default" | "primary" | "danger" | "accent" | "renew" | "whatsapp" | "call" | "money";

interface Props {
  icon: ReactNode;
  label: string;
  tone?: Tone;
  /** Opens a page (or, with `external`, another site in a new tab). */
  href?: string;
  external?: boolean;
  onClick?: () => void;
  loading?: boolean;
  disabled?: boolean;
}

export function ActionTile({ icon, label, tone = "default", href, external, onClick, loading, disabled }: Props) {
  const className = `action-tile action-tile--${tone} tone-${tone}`;
  const content = (
    <>
      {loading ? <span className="spinner" aria-hidden /> : icon}
      <span className="action-tile__label">{label}</span>
    </>
  );
  if (href && external) {
    return (
      <a href={href} className={className} target="_blank" rel="noopener noreferrer">
        {content}
      </a>
    );
  }
  if (href) {
    return (
      <Link href={href} className={className}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" className={className} onClick={onClick} disabled={disabled || loading} aria-busy={loading || undefined}>
      {content}
    </button>
  );
}

/** How many tiles share a row: up to three in one row, four as two by two, more as rows of three. */
export function tileColumns(count: number): number {
  if (count <= 3) return Math.max(1, count);
  return count === 4 ? 2 : 3;
}

/** The tiles, spread across the full width. Every row is filled edge to edge: a last row with fewer tiles stretches them, so there are no gaps. */
export function ActionTiles({ children }: { children: ReactNode }) {
  const columns = tileColumns(Children.toArray(children).length);
  return (
    <div className="action-tiles" style={{ "--tile-cols": columns } as CSSProperties}>
      {children}
    </div>
  );
}
