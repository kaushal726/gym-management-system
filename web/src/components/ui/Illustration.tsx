/* Original cat illustrations for status screens, drawn in SVG with theme colours (nothing uploaded or fetched).
 * They move a little (blink, tail, floating zzz, falling tears) and stay still for people who turn motion off. */

/** The tears are the only blue in the set. */
const TEAR = "#6cc0f5";

export type IllustrationKind = "lost" | "locked" | "sleeping" | "happy" | "sad";

const SIZE = 180;

function CatBody({ eyes = "open" }: { eyes?: "open" | "closed" | "sad" }) {
  const sad = eyes === "sad";
  return (
    <g>
      {/* tail: up when happy, hanging down when sad */}
      <path className="art-tail" d={sad ? "M130 144 C 160 148, 170 164, 150 168" : "M128 138 C 156 134, 162 106, 146 96"} fill="none" stroke="var(--art-fur-dark)" strokeWidth="10" strokeLinecap="round" />
      {/* body */}
      <ellipse cx="96" cy="132" rx="40" ry="30" fill="var(--art-fur)" />
      {/* paws */}
      <ellipse cx="78" cy="158" rx="10" ry="6" fill="var(--art-fur-dark)" />
      <ellipse cx="112" cy="158" rx="10" ry="6" fill="var(--art-fur-dark)" />
      {/* head */}
      {/* ears: perked up, or drooping out to the sides when sad */}
      <path d={sad ? "M62 66 L 48 46 L 83 53 Z" : "M62 64 L 66 34 L 84 52 Z"} fill="var(--art-fur)" />
      <path d={sad ? "M130 66 L 144 46 L 109 53 Z" : "M130 64 L 126 34 L 108 52 Z"} fill="var(--art-fur)" />
      <path d={sad ? "M56 52 L 63 60 L 74 56 Z" : "M67 42 L 70 56 L 79 52 Z"} fill="var(--art-pink)" />
      <path d={sad ? "M136 52 L 129 60 L 118 56 Z" : "M125 42 L 122 56 L 113 52 Z"} fill="var(--art-pink)" />
      <circle cx="96" cy="78" r="36" fill="var(--art-fur)" />
      {/* stripes */}
      <path d="M90 44 q 6 8 12 0" fill="none" stroke="var(--art-fur-dark)" strokeWidth="3" strokeLinecap="round" />
      <path d="M86 52 q 10 8 20 0" fill="none" stroke="var(--art-fur-dark)" strokeWidth="3" strokeLinecap="round" />
      {/* face */}
      {sad ? (
        <g>
          <g className="art-eyes">
            <ellipse cx="82" cy="79" rx="6.5" ry="8" fill="var(--art-ink)" />
            <ellipse cx="110" cy="79" rx="6.5" ry="8" fill="var(--art-ink)" />
            <circle cx="84" cy="75.5" r="2.4" fill="#fff" />
            <circle cx="112" cy="75.5" r="2.4" fill="#fff" />
            <circle cx="80.4" cy="82.5" r="1.2" fill="#fff" />
            <circle cx="108.4" cy="82.5" r="1.2" fill="#fff" />
          </g>
          {/* brows slope up in the middle */}
          <path d="M70 68 L 90 61" fill="none" stroke="var(--art-ink)" strokeWidth="3" strokeLinecap="round" />
          <path d="M122 68 L 102 61" fill="none" stroke="var(--art-ink)" strokeWidth="3" strokeLinecap="round" />
        </g>
      ) : eyes === "open" ? (
        <g className="art-eyes">
          <ellipse cx="82" cy="78" rx="5" ry="6.5" fill="var(--art-ink)" />
          <ellipse cx="110" cy="78" rx="5" ry="6.5" fill="var(--art-ink)" />
          <circle cx="83.5" cy="75.5" r="1.6" fill="#fff" />
          <circle cx="111.5" cy="75.5" r="1.6" fill="#fff" />
        </g>
      ) : (
        <g>
          <path d="M76 79 q 6 5 12 0" fill="none" stroke="var(--art-ink)" strokeWidth="3" strokeLinecap="round" />
          <path d="M104 79 q 6 5 12 0" fill="none" stroke="var(--art-ink)" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      <path d="M93 88 L 99 88 L 96 92 Z" fill="var(--art-pink)" />
      {sad ? (
        <path d="M96 92 v 2 M96 94 q -4 -3 -8 3 M96 94 q 4 -3 8 3" fill="none" stroke="var(--art-ink)" strokeWidth="2" strokeLinecap="round" />
      ) : (
        <path d="M96 92 q -4 5 -8 2 M96 92 q 4 5 8 2" fill="none" stroke="var(--art-ink)" strokeWidth="2" strokeLinecap="round" />
      )}
      <path d="M70 88 L 52 84 M70 93 L 52 95 M122 88 L 140 84 M122 93 L 140 95" stroke="var(--art-ink)" strokeWidth="1.6" strokeLinecap="round" opacity="0.55" />
      <ellipse cx="74" cy="90" rx="5" ry="3" fill="var(--art-pink)" opacity="0.5" />
      <ellipse cx="118" cy="90" rx="5" ry="3" fill="var(--art-pink)" opacity="0.5" />
    </g>
  );
}

function Extra({ kind }: { kind: IllustrationKind }) {
  switch (kind) {
    case "lost":
      return (
        <g className="art-float">
          <circle cx="150" cy="40" r="16" fill="var(--accent-soft)" />
          <text x="150" y="47" textAnchor="middle" fontSize="20" fontWeight="700" fill="var(--accent-strong)" fontFamily="var(--font-sans)">
            ?
          </text>
        </g>
      );
    case "locked":
      return (
        <g className="art-float">
          <rect x="136" y="38" width="28" height="24" rx="6" fill="var(--accent-strong)" />
          <path d="M142 38 v -6 a 8 8 0 0 1 16 0 v 6" fill="none" stroke="var(--accent-strong)" strokeWidth="4" />
          <circle cx="150" cy="50" r="3" fill="#fff" />
        </g>
      );
    case "sleeping":
      return (
        <g fill="var(--accent-strong)" fontFamily="var(--font-sans)" fontWeight="700">
          <text className="art-zzz" x="136" y="50" fontSize="16">
            z
          </text>
          <text className="art-zzz art-zzz--2" x="148" y="36" fontSize="20">
            z
          </text>
          <text className="art-zzz art-zzz--3" x="162" y="20" fontSize="24">
            z
          </text>
        </g>
      );
    case "sad":
      return (
        <g>
          {/* wet streaks under the eyes, then tears that run down and fall */}
          <path d="M80 88 q -2 10 0 20" fill="none" stroke={TEAR} strokeWidth="3.5" strokeLinecap="round" opacity="0.55" />
          <path d="M112 88 q 2 10 0 20" fill="none" stroke={TEAR} strokeWidth="3.5" strokeLinecap="round" opacity="0.55" />
          {[
            [80, 98, ""],
            [80, 98, "art-tear--2"],
            [112, 98, "art-tear--3"],
            [112, 98, "art-tear--4"],
          ].map(([x, y, extra]) => (
            <g key={`${x}-${extra}`} transform={`translate(${x} ${y})`}>
              <g className={`art-tear ${extra}`}>
                <path d="M0 -7 C 5 0 6 4 0 7 C -6 4 -5 0 0 -7 Z" fill={TEAR} />
              </g>
            </g>
          ))}
          <ellipse className="art-puddle" cx="96" cy="166" rx="26" ry="4.5" fill={TEAR} opacity="0.45" />
          {/* the lock says why */}
          <g className="art-float">
            <rect x="140" y="30" width="24" height="20" rx="5" fill="var(--accent-strong)" />
            <path d="M145 30 v -5 a 7 7 0 0 1 14 0 v 5" fill="none" stroke="var(--accent-strong)" strokeWidth="3.5" />
            <circle cx="152" cy="40" r="2.6" fill="#fff" />
          </g>
        </g>
      );
    case "happy":
      return (
        <g className="art-float" fill="var(--warning)">
          <path d="M150 24 l 3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1 z" />
          <path d="M36 40 l 2 5 5 .5 -4 3.5 1 5 -4 -2.5 -4 2.5 1 -5 -4 -3.5 5 -.5 z" opacity="0.8" />
        </g>
      );
  }
}

export function Illustration({ kind, size = SIZE }: { kind: IllustrationKind; size?: number }) {
  return (
    <svg className="art" width={size} height={size} viewBox="0 0 192 192" role="img" aria-hidden>
      <ellipse cx="96" cy="166" rx="58" ry="8" fill="var(--art-shadow)" />
      <CatBody eyes={kind === "sleeping" ? "closed" : kind === "sad" ? "sad" : "open"} />
      <Extra kind={kind} />
    </svg>
  );
}
