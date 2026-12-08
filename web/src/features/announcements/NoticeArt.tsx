/* The illustration on a poster-style notice. One small flat drawing per art; they all fill the same 343 x 276 stage and keep to the
 * right side so the headline on the left stays readable. Colours come from the notice's own palette (see .announce-poster in ui.css). */
import type { ReactElement } from "react";
import type { AnnouncementArt } from "../../../../shared/announcements.ts";

const INK = "var(--n-ink)";
const LIME = "var(--n-lime)";
const SUN = "var(--n-sun)";
const PINK = "var(--n-pink)";
const BLUE = "var(--n-blue)";
const WHITE = "#fff";

const Sparkle = ({ x, y, s, fill }: { x: number; y: number; s: number; fill: string }) => (
  <path d={`M${x} ${y - s}l${s * 0.28} ${s * 0.72} ${s * 0.72} ${s * 0.28}-${s * 0.72} ${s * 0.28}-${s * 0.28} ${s * 0.72}-${s * 0.28}-${s * 0.72}-${s * 0.72}-${s * 0.28} ${s * 0.72}-${s * 0.28}z`} fill={fill} />
);

const ARTS: Record<AnnouncementArt, ReactElement> = {
  BILL: (
    <>
      <g transform="rotate(-9 230 160)"><rect x="168" y="86" width="104" height="140" rx="12" fill={SUN} /></g>
      <g transform="rotate(7 250 170)">
        <path d="M196 92h96a8 8 0 0 1 8 8v132l-12-8-12 8-12-8-12 8-12-8-12 8-12-8-12 8V100a8 8 0 0 1 8-8z" fill={WHITE} />
        <path d="M212 112h40" strokeWidth="5" />
        <path d="M212 130h68M212 146h56M212 162h62" stroke="#c9c9c2" strokeWidth="4" />
        <rect x="212" y="182" width="58" height="22" rx="7" fill={BLUE} />
      </g>
      <g transform="rotate(-8 190 222)">
        <path d="M170 196l5-9h26l5 9" fill={LIME} />
        <rect x="150" y="196" width="76" height="52" rx="12" fill={LIME} />
        <circle cx="188" cy="222" r="15" fill={WHITE} />
        <circle cx="188" cy="222" r="7" fill={INK} />
      </g>
      <circle cx="304" cy="86" r="17" fill={LIME} />
      <path d="M296 86l6 6 11-12" fill="none" strokeWidth="3.5" />
      <Sparkle x={150} y={84} s={14} fill={PINK} />
    </>
  ),
  SPARK: (
    <>
      <g transform="rotate(8 250 170)"><rect x="190" y="104" width="110" height="130" rx="16" fill={WHITE} /></g>
      <Sparkle x={248} y={172} s={64} fill={SUN} />
      <circle cx="306" cy="92" r="17" fill={LIME} />
      <path d="M298 92l6 6 11-12" fill="none" strokeWidth="3.5" />
      <Sparkle x={196} y={92} s={16} fill={PINK} />
      <Sparkle x={310} y={222} s={13} fill={WHITE} />
      <circle cx="182" cy="226" r="9" fill={BLUE} />
    </>
  ),
  CHART: (
    <>
      <g transform="rotate(6 250 170)">
        <rect x="186" y="96" width="118" height="140" rx="16" fill={WHITE} />
        <rect x="206" y="178" width="20" height="38" rx="5" fill={SUN} />
        <rect x="236" y="156" width="20" height="60" rx="5" fill={LIME} />
        <rect x="266" y="126" width="20" height="90" rx="5" fill={BLUE} />
      </g>
      <path d="M176 150l34-34 20 14 46-46" fill="none" strokeWidth="4" />
      <path d="M262 84h14v14" fill="none" strokeWidth="4" />
      <Sparkle x={158} y={224} s={14} fill={PINK} />
    </>
  ),
  BELL: (
    <>
      <g transform="rotate(10 250 170)">
        <path d="M250 96c-30 0-46 22-46 52v28l-14 24h120l-14-24v-28c0-30-16-52-46-52z" fill={SUN} />
        <path d="M230 203a20 20 0 0 0 40 0z" fill={LIME} />
        <circle cx="250" cy="90" r="8" fill={WHITE} />
      </g>
      <path d="M176 130c-8 10-8 24 0 34M164 118c-14 16-14 42 0 58" fill="none" strokeWidth="3.5" />
      <path d="M322 120c8 10 8 24 0 34M334 108c14 16 14 42 0 58" fill="none" strokeWidth="3.5" />
      <circle cx="306" cy="226" r="14" fill={PINK} />
      <Sparkle x={168} y={226} s={12} fill={WHITE} />
    </>
  ),
  CALENDAR: (
    <>
      <g transform="rotate(-7 250 170)">
        <rect x="190" y="104" width="116" height="124" rx="14" fill={WHITE} />
        <path d="M190 118a14 14 0 0 1 14-14h88a14 14 0 0 1 14 14v22H190z" fill={BLUE} />
        <path d="M218 94v22M278 94v22" strokeWidth="5" />
        {[0, 1, 2].flatMap((r) => [0, 1, 2, 3].map((c) => <circle key={`${r}${c}`} cx={210 + c * 27} cy={160 + r * 22} r="5" fill={r === 1 && c === 2 ? "none" : "#c9c9c2"} stroke="none" />))}
        <circle cx="264" cy="182" r="13" fill={LIME} />
      </g>
      <circle cx="312" cy="98" r="17" fill={SUN} />
      <path d="M312 88v11l7 4" fill="none" strokeWidth="3" />
      <Sparkle x={164} y={230} s={13} fill={PINK} />
    </>
  ),
};

export function NoticeArt({ art }: { art: AnnouncementArt }) {
  return (
    <svg className="announce-poster__art" viewBox="0 0 343 276" aria-hidden stroke={INK} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
      {ARTS[art]}
    </svg>
  );
}
