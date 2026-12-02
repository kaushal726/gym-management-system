/* The start and the finish of a move as two stick figures, drawn from the angles in shared/workouts.ts (see shared/pose.ts). */
import { useEffect, useState } from "react";
import { PiPlayFill, PiPauseFill, PiArrowRightBold } from "react-icons/pi";
import { FLOOR_Y, FRAME_HEIGHT, FRAME_WIDTH, HEAD_RADIUS, layoutFigure, type Figure, type Pose } from "../../../../shared/pose.ts";

const WEIGHT_RADIUS = 4.5;

const line = (...pts: { x: number; y: number }[]) => pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");

function PoseFigure({ figure, weight }: { figure: Figure; weight: boolean }) {
  const { head, neck, elbow, wrist, hip, knee, ankle, toe, far, support } = figure;
  return (
    <svg className="pose__svg" viewBox={`0 0 ${FRAME_WIDTH} ${FRAME_HEIGHT}`} aria-hidden>
      <line className="pose__floor" x1="4" y1={FLOOR_Y} x2={FRAME_WIDTH - 4} y2={FLOOR_Y} />
      {support && <rect className="pose__support" x={support.x1} y={support.y} width={support.x2 - support.x1} height={FLOOR_Y - support.y} rx="2" />}
      {far && <path className="pose__body pose__far" d={line(hip, far.knee, far.ankle, far.toe)} />}
      <path className="pose__body" d={line(hip, neck)} strokeWidth={5} />
      <path className="pose__body" d={line(hip, knee, ankle, toe)} />
      <path className="pose__body" d={line(neck, elbow, wrist)} />
      <circle className="pose__head" cx={head.x} cy={head.y} r={HEAD_RADIUS} />
      {weight && <circle className="pose__weight" cx={wrist.x} cy={wrist.y} r={WEIGHT_RADIUS} />}
    </svg>
  );
}

export function PoseStrip({ pose, name }: { pose: Pose; name: string }) {
  const [playing, setPlaying] = useState(false);
  const [frameIndex, setFrameIndex] = useState(0);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setFrameIndex(i => (i + 1) % pose.frames.length), 1400);
    return () => window.clearInterval(timer);
  }, [playing, pose]);
  const figures = pose.frames.map((frame) => layoutFigure(frame, pose.ground));
  const labels = figures.length === 1 ? ["Hold"] : ["Start", "Finish"];
  return (
    <div className="pose-guide">
      {figures.length > 1 && <div className="pose-playback"><button type="button" aria-pressed={playing} onClick={() => setPlaying(v => !v)}>{playing ? <PiPauseFill aria-hidden /> : <PiPlayFill aria-hidden />}{playing ? "Pause positions" : "Play positions"}</button><span>Key positions · not real-time tempo</span></div>}
      {playing ? <div className="pose-preview"><PoseFigure figure={figures[frameIndex]} weight={!!pose.weight} /><p className="pose__cap">{labels[frameIndex]} position</p></div> : <div className="pose" role="img" aria-label={`${name}: ${labels.join(" and ").toLowerCase()} position`}>
      {figures.map((f, i) => (
        <div className="pose__item" key={i}>
          {i > 0 && <PiArrowRightBold className="pose__arrow" aria-hidden />}
          <figure className="pose__frame">
            <PoseFigure figure={f} weight={!!pose.weight} />
            <figcaption className="pose__cap">{labels[i]}</figcaption>
          </figure>
        </div>
      ))}
    </div>}
    </div>
  );
}
