import type { BodyPartId } from "../../../../shared/workouts.ts";

/** A stylized muscle map, deliberately illustrative rather than an anatomical diagram. */
export function MuscleArt({ part, back = false }: { part?: BodyPartId; back?: boolean }) {
  const fill = (id: BodyPartId) => part === id || !part ? "var(--accent)" : "var(--border-strong)";
  return <svg className="wk-anatomy" viewBox="0 0 180 260" role="img" aria-label={`${part ?? "Full body"} muscle illustration, ${back ? "back" : "front"} view`}>
    <ellipse cx="90" cy="247" rx="59" ry="7" fill="var(--border)" opacity=".5" />
    <g stroke="var(--surface)" strokeWidth="2" strokeLinejoin="round">
      <path d="M78 39L77 51 57 58 45 76 36 113 24 151 29 160 40 156 54 121 62 100 65 134 59 153 64 194 69 231 65 242 82 242 87 195 90 165 93 195 98 242 115 242 111 231 116 194 121 153 115 134 118 100 126 121 140 156 151 160 156 151 144 113 135 76 123 58 103 51 102 39Z" fill="var(--surface-3)" />
      <rect x="76" y="10" width="28" height="35" rx="13" fill="var(--border-strong)" />
      <path d="M58 60Q44 65 45 86L59 88 69 64ZM122 60Q136 65 135 86L121 88 111 64Z" fill={fill("shoulders")} />
      <path d="M46 88L59 91 52 116 39 114ZM121 91L134 88 141 114 128 116Z" fill={fill(back ? "triceps" : "biceps")} />
      <path d="M38 118L50 121 38 150 28 151ZM130 121L142 118 152 151 142 150Z" fill={fill("forearms")} />
      {back ? <><path d="M70 57L89 67 110 57 115 91 106 126 90 138 74 126 65 91Z" fill={fill("back")} /><path d="M66 137Q76 130 89 141L87 164 62 160ZM91 141Q104 130 114 137L118 160 93 164Z" fill={fill("glutes")} /></> : <><path d="M69 63L88 67 88 89Q73 100 64 88ZM92 67L111 63 116 88Q107 100 92 89Z" fill={fill("chest")} /><path d="M76 99L87 99 87 113 75 113ZM93 99L104 99 105 113 93 113ZM75 117L87 117 87 133 77 130ZM93 117L105 117 103 130 93 133Z" fill={fill("core")} /></>}
      <path d="M63 165L85 168 81 196 68 196ZM95 168L117 165 112 196 99 196Z" fill={fill(back ? "hamstrings" : "quads")} />
      <path d="M68 201L81 201 79 228 72 228ZM99 201L112 201 108 228 101 228Z" fill={fill("calves")} />
    </g>
  </svg>;
}
