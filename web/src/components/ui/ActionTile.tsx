/* A small square action: the icon over its label. A row of these replaces long full-width buttons, and they sit left-aligned. */
import type { ReactNode } from "react";
import { Link } from "../../lib/router.tsx";

type Tone = "default" | "primary" | "danger";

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
  const className = `action-tile action-tile--${tone}`;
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

/** The row the tiles sit in. */
export function ActionTiles({ children }: { children: ReactNode }) {
  return <div className="action-tiles">{children}</div>;
}
