/* A tiny stick-figure engine for the workout pictures. A pose is five angles (and optionally a second leg); this works out where
 * every joint sits in a 120 x 100 picture and how the figure rests on the floor, a bench or a seat. Nothing is drawn here: the
 * app turns the points into SVG, and the tests check that every pose of every exercise is a real, whole figure inside the frame. */

export const FRAME_WIDTH = 120;
export const FRAME_HEIGHT = 100;
export const FLOOR_Y = 94;
export const HEAD_RADIUS = 6;

/** Segment lengths, in picture units. A standing figure with its arms overhead still fits the frame. */
export const LIMB = { torso: 25, head: 10, upper: 12.5, fore: 12, thigh: 19, shin: 18.5, foot: 6 } as const;

/** Heights of the bench and the seat above the floor. */
export const BENCH_HEIGHT = 18;
export const SEAT_HEIGHT = 20;

/**
 * Angles are in degrees, the way a maths class draws them, the figure facing right: 0 points forward, 90 up, 180 back,
 * 270 down. `torso` is the direction from the hip up to the shoulder, `upper` and `fore` the arm from the shoulder, and
 * `thigh` and `shin` the leg from the hip.
 */
export interface PoseFrame {
  torso: number;
  upper: number;
  fore: number;
  thigh: number;
  shin: number;
  /** The far leg, when it does something different from the near one (a lunge). */
  far?: { thigh: number; shin: number };
  /** Heels lifted this far off the floor (a calf raise). */
  lift?: number;
  /** Overrides the pose's grounding for this frame (the top of a bridge rests on the shoulders, not the hips). */
  ground?: Ground;
}

/**
 * feet: the lowest ankle stands on the floor. hands-feet: the lowest of the ankles and the wrist does (planks, push-ups).
 * floor: lying on the floor, hip down. floor-shoulder: lying with the shoulders down. bench: lying on a bench. seat: sitting.
 */
export type Ground = "feet" | "hands-feet" | "floor" | "floor-shoulder" | "bench" | "seat";

export interface Pose {
  ground: Ground;
  /** A dumbbell or barbell plate at the hand. */
  weight?: boolean;
  /** One frame for a hold, two for a move: where it starts and where it ends. */
  frames: [PoseFrame] | [PoseFrame, PoseFrame];
}

export interface Point {
  x: number;
  y: number;
}

export interface Figure {
  head: Point;
  neck: Point;
  shoulder: Point;
  elbow: Point;
  wrist: Point;
  hip: Point;
  knee: Point;
  ankle: Point;
  toe: Point;
  far?: { knee: Point; ankle: Point; toe: Point };
  support?: { kind: "bench" | "seat"; x1: number; x2: number; y: number };
}

const rad = (deg: number) => (deg * Math.PI) / 180;
/** A unit step in a direction, with the picture's y axis pointing down. */
const step = (deg: number): Point => ({ x: Math.cos(rad(deg)), y: -Math.sin(rad(deg)) });
const along = (from: Point, deg: number, length: number): Point => {
  const d = step(deg);
  return { x: from.x + d.x * length, y: from.y + d.y * length };
};
const shifted = (p: Point, dx: number, dy: number): Point => ({ x: p.x + dx, y: p.y + dy });

/** Where the hip goes for the lying and sitting poses, left to right. */
const LYING_HIP_X = 72;
const SEATED_HIP_X = 62;
const STANDING_ANKLE_X = 58;
const PLANK_HIP_X = 60;
const FLOOR_CLEARANCE = 2;

export function layoutFigure(frame: PoseFrame, defaultGround: Ground): Figure {
  const ground = frame.ground ?? defaultGround;
  const hip = { x: 0, y: 0 };
  const neck = along(hip, frame.torso, LIMB.torso);
  const head = along(hip, frame.torso, LIMB.torso + LIMB.head);
  const elbow = along(neck, frame.upper, LIMB.upper);
  const wrist = along(elbow, frame.fore, LIMB.fore);
  const knee = along(hip, frame.thigh, LIMB.thigh);
  const ankle = along(knee, frame.shin, LIMB.shin);
  const farKnee = frame.far ? along(hip, frame.far.thigh, LIMB.thigh) : undefined;
  const farAnkle = frame.far && farKnee ? along(farKnee, frame.far.shin, LIMB.shin) : undefined;
  const lift = frame.lift ?? 0;

  let dx = 0;
  let dy = 0;
  let support: Figure["support"];
  switch (ground) {
    case "feet":
      dx = STANDING_ANKLE_X - ankle.x;
      dy = FLOOR_Y - FLOOR_CLEARANCE - Math.max(ankle.y, farAnkle?.y ?? ankle.y) - lift;
      break;
    case "hands-feet":
      dx = PLANK_HIP_X - hip.x;
      dy = FLOOR_Y - FLOOR_CLEARANCE - Math.max(ankle.y, wrist.y, farAnkle?.y ?? ankle.y);
      break;
    case "floor":
      dx = LYING_HIP_X - hip.x;
      dy = FLOOR_Y - FLOOR_CLEARANCE - 4;
      break;
    case "floor-shoulder":
      dx = LYING_HIP_X - hip.x;
      dy = FLOOR_Y - FLOOR_CLEARANCE - 4 - neck.y;
      break;
    case "bench":
      dx = LYING_HIP_X - hip.x;
      dy = FLOOR_Y - BENCH_HEIGHT - 4;
      support = { kind: "bench", x1: LYING_HIP_X - 46, x2: LYING_HIP_X + 8, y: FLOOR_Y - BENCH_HEIGHT };
      break;
    case "seat":
      dx = SEATED_HIP_X - hip.x;
      dy = FLOOR_Y - SEAT_HEIGHT - 4;
      support = { kind: "seat", x1: SEATED_HIP_X - 12, x2: SEATED_HIP_X + 14, y: FLOOR_Y - SEAT_HEIGHT };
      break;
  }

  const move = (p: Point) => shifted(p, dx, dy);
  const toeOf = (a: Point): Point => ({ x: a.x + LIMB.foot, y: a.y + (lift > 0 ? lift : 0) });
  const moved = { ankle: move(ankle) };
  return {
    head: move(head),
    neck: move(neck),
    shoulder: move(neck),
    elbow: move(elbow),
    wrist: move(wrist),
    hip: move(hip),
    knee: move(knee),
    ankle: moved.ankle,
    toe: toeOf(moved.ankle),
    far: farKnee && farAnkle ? { knee: move(farKnee), ankle: move(farAnkle), toe: toeOf(move(farAnkle)) } : undefined,
    support,
  };
}

/** Every point a figure draws, for checking it stays in the picture. */
export function figurePoints(f: Figure): Point[] {
  return [f.head, f.neck, f.elbow, f.wrist, f.hip, f.knee, f.ankle, f.toe, ...(f.far ? [f.far.knee, f.far.ankle, f.far.toe] : [])];
}
