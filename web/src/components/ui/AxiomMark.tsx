/* The Axiom mark: five folded planes. Drawn inline so it needs no file and scales with its text. The five shades come
 * from --axiom-1..5 (tokens.css), so on a dark page they are lifted and the mark stays clear. */
export function AxiomMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 126 103" aria-hidden focusable="false">
      <polygon points="21,47 75,1 63,65" style={{ fill: "var(--axiom-1)" }} />
      <polygon points="75,1 63,65 126,102" style={{ fill: "var(--axiom-2)" }} />
      <polygon points="21,47 0,102 29,66" style={{ fill: "var(--axiom-3)" }} />
      <polygon points="21,47 29,66 63,65" style={{ fill: "var(--axiom-4)" }} />
      <polygon points="29,66 63,65 0,102" style={{ fill: "var(--axiom-5)" }} />
    </svg>
  );
}
