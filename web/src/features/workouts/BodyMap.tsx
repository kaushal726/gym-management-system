/* A body map, front and back, drawn in SVG with theme colours. The muscles an exercise works light up: the main ones in the
 * accent colour, the helpers in a soft tint. With `onSelect` every muscle is a button, so a tap on the map opens that body part. */
import type { KeyboardEvent } from "react";
import { MUSCLE_LABEL, type MuscleId } from "../../../../shared/workouts.ts";

type Shape = { kind: "ellipse"; cx: number; cy: number; rx: number; ry: number } | { kind: "path"; d: string } | { kind: "rect"; x: number; y: number; w: number; h: number; r: number };

const ellipse = (cx: number, cy: number, rx: number, ry: number): Shape => ({ kind: "ellipse", cx, cy, rx, ry });
/** The same ellipse on the other side of the body (the map is 120 wide, the centre line is x = 60). */
const pair = (cx: number, cy: number, rx: number, ry: number): Shape[] => [ellipse(cx, cy, rx, ry), ellipse(120 - cx, cy, rx, ry)];

type Region = { muscle: MuscleId; shapes: Shape[] };
type View = "front" | "back";

const FRONT: Region[] = [
  { muscle: "shoulders", shapes: pair(31, 52, 10, 10) },
  { muscle: "chest", shapes: [{ kind: "path", d: "M38 56 Q52 52 59 60 L59 82 Q46 88 36 78 Z" }, { kind: "path", d: "M82 56 Q68 52 61 60 L61 82 Q74 88 84 78 Z" }] },
  { muscle: "biceps", shapes: pair(24, 76, 7, 16) },
  { muscle: "forearms", shapes: pair(19, 120, 6, 20) },
  { muscle: "abs", shapes: [92, 104, 116].map((y) => ({ kind: "rect", x: 52, y, w: 16, h: 10, r: 4 }) as Shape) },
  { muscle: "obliques", shapes: [{ kind: "path", d: "M40 92 Q47 90 49 94 L49 122 Q42 122 38 112 Z" }, { kind: "path", d: "M80 92 Q73 90 71 94 L71 122 Q78 122 82 112 Z" }] },
  { muscle: "quads", shapes: pair(45, 182, 11, 32) },
  { muscle: "calves", shapes: pair(44, 246, 7, 19) },
];

const BACK: Region[] = [
  { muscle: "traps", shapes: [{ kind: "path", d: "M60 38 L44 46 Q50 62 60 72 Q70 62 76 46 Z" }] },
  { muscle: "rearDelts", shapes: pair(31, 52, 10, 10) },
  { muscle: "upperBack", shapes: [{ kind: "rect", x: 50, y: 70, w: 20, h: 16, r: 6 }] },
  { muscle: "lats", shapes: [{ kind: "path", d: "M38 62 Q46 72 50 92 L50 106 Q40 100 36 84 Z" }, { kind: "path", d: "M82 62 Q74 72 70 92 L70 106 Q80 100 84 84 Z" }] },
  { muscle: "triceps", shapes: pair(24, 76, 7, 16) },
  { muscle: "forearms", shapes: pair(19, 120, 6, 20) },
  { muscle: "lowerBack", shapes: [{ kind: "rect", x: 50, y: 108, w: 20, h: 22, r: 6 }] },
  { muscle: "glutes", shapes: pair(48, 146, 12, 11) },
  { muscle: "hamstrings", shapes: pair(45, 186, 11, 30) },
  { muscle: "calves", shapes: pair(44, 246, 8, 20) },
];

/** The body itself, behind the muscles. */
const SILHOUETTE: Shape[] = [
  ellipse(60, 16, 12, 12),
  { kind: "rect", x: 54, y: 26, w: 12, h: 14, r: 4 },
  { kind: "path", d: "M34 46 Q60 36 86 46 L84 104 Q82 126 80 134 L40 134 Q38 126 36 104 Z" },
  ellipse(60, 140, 25, 14),
  ...pair(24, 76, 9, 27),
  ...pair(19, 120, 7, 24),
  ...pair(17, 148, 6, 6),
  ...pair(45, 184, 14, 40),
  ...pair(44, 246, 9, 25),
  ...pair(44, 274, 9, 4),
];

function Drawn({ shape }: { shape: Shape }) {
  if (shape.kind === "ellipse") return <ellipse cx={shape.cx} cy={shape.cy} rx={shape.rx} ry={shape.ry} />;
  if (shape.kind === "rect") return <rect x={shape.x} y={shape.y} width={shape.w} height={shape.h} rx={shape.r} />;
  return <path d={shape.d} />;
}

/** Which side shows an exercise's main muscles best. */
const BACK_MUSCLES: ReadonlySet<MuscleId> = new Set(["rearDelts", "traps", "upperBack", "lats", "lowerBack", "triceps", "glutes", "hamstrings"]);
export function viewFor(primary: readonly MuscleId[]): View {
  const back = primary.filter((m) => BACK_MUSCLES.has(m)).length;
  return back > primary.length / 2 ? "back" : "front";
}

interface Props {
  primary?: readonly MuscleId[];
  secondary?: readonly MuscleId[];
  /** Both sides, or only one. */
  view?: View | "both";
  size?: "sm" | "md" | "lg";
  onSelect?: (muscle: MuscleId) => void;
  label?: string;
}

export function BodyMap({ primary = [], secondary = [], view = "both", size = "md", onSelect, label = "Body map" }: Props) {
  const views: View[] = view === "both" ? ["front", "back"] : [view];
  const stateOf = (m: MuscleId) => (primary.includes(m) ? "primary" : secondary.includes(m) ? "secondary" : "none");
  const press = (m: MuscleId) => (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect?.(m);
    }
  };
  return (
    <div className={`bodymap bodymap--${size}`} role="group" aria-label={label}>
      {views.map((v) => (
        <figure className="bodymap__fig" key={v}>
          <svg className="bodymap__svg" viewBox="0 0 120 282" aria-hidden={onSelect ? undefined : true}>
            <g className="bodymap__base">
              {SILHOUETTE.map((s, i) => (
                <Drawn key={i} shape={s} />
              ))}
            </g>
            {(v === "front" ? FRONT : BACK).map((r) => (
              <g
                key={r.muscle}
                className={onSelect ? "bodymap__muscle bodymap__hit" : "bodymap__muscle"}
                data-state={stateOf(r.muscle)}
                {...(onSelect ? { role: "button", tabIndex: 0, "aria-label": MUSCLE_LABEL[r.muscle], onClick: () => onSelect(r.muscle), onKeyDown: press(r.muscle) } : {})}
              >
                {r.shapes.map((s, i) => (
                  <Drawn key={i} shape={s} />
                ))}
              </g>
            ))}
          </svg>
          {size !== "sm" && <figcaption className="bodymap__cap">{v === "front" ? "Front" : "Back"}</figcaption>}
        </figure>
      ))}
    </div>
  );
}
