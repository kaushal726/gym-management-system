import { describe, expect, it } from "vitest";
import { BENCH_HEIGHT, FLOOR_Y, FRAME_HEIGHT, FRAME_WIDTH, HEAD_RADIUS, LIMB, SEAT_HEIGHT, figurePoints, layoutFigure, type Point, type Pose, type PoseFrame } from "../shared/pose.ts";
import { BODY_PARTS, BODY_PART_IDS, MUSCLES, MUSCLE_LABEL, PART_OF_MUSCLE, POSES, PROGRAMS, bodyPartOf, type PoseKey } from "../shared/workouts.ts";

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const MARGIN = 3;
const poseEntries = Object.entries(POSES) as [PoseKey, Pose][];

describe("poses", () => {
  it("keep every limb its own length, in every frame", () => {
    for (const [name, pose] of poseEntries) {
      for (const frame of pose.frames as readonly PoseFrame[]) {
        const f = layoutFigure(frame, pose.ground);
        expect(dist(f.hip, f.neck), name).toBeCloseTo(LIMB.torso, 6);
        expect(dist(f.neck, f.head), name).toBeCloseTo(LIMB.head, 6);
        expect(dist(f.neck, f.elbow), name).toBeCloseTo(LIMB.upper, 6);
        expect(dist(f.elbow, f.wrist), name).toBeCloseTo(LIMB.fore, 6);
        expect(dist(f.hip, f.knee), name).toBeCloseTo(LIMB.thigh, 6);
        expect(dist(f.knee, f.ankle), name).toBeCloseTo(LIMB.shin, 6);
      }
    }
  });

  it("stay whole inside the picture, head included", () => {
    for (const [name, pose] of poseEntries) {
      pose.frames.forEach((frame, i) => {
        const f = layoutFigure(frame, pose.ground);
        for (const p of figurePoints(f)) {
          expect(p.x, `${name} frame ${i}`).toBeGreaterThanOrEqual(MARGIN);
          expect(p.x, `${name} frame ${i}`).toBeLessThanOrEqual(FRAME_WIDTH - MARGIN);
          expect(p.y, `${name} frame ${i}`).toBeLessThanOrEqual(FLOOR_Y + 1);
        }
        expect(f.head.y - HEAD_RADIUS, `${name} frame ${i} head`).toBeGreaterThanOrEqual(0);
        expect(f.head.y + HEAD_RADIUS, name).toBeLessThanOrEqual(FRAME_HEIGHT);
      });
    }
  });

  it("rest on the floor, the bench or the seat they say they do", () => {
    for (const [name, pose] of poseEntries) {
      for (const frame of pose.frames as readonly PoseFrame[]) {
        const f = layoutFigure(frame, pose.ground);
        const ground = frame.ground ?? pose.ground;
        if (ground === "feet") {
          const lowest = Math.max(f.ankle.y, f.far?.ankle.y ?? f.ankle.y) + (frame.lift ?? 0);
          expect(lowest, name).toBeCloseTo(FLOOR_Y - 2, 6);
        }
        if (ground === "hands-feet") expect(Math.max(f.ankle.y, f.wrist.y), name).toBeCloseTo(FLOOR_Y - 2, 6);
        if (ground === "bench") expect(f.support?.y, name).toBe(FLOOR_Y - BENCH_HEIGHT);
        if (ground === "seat") expect(f.support?.y, name).toBe(FLOOR_Y - SEAT_HEIGHT);
        if (ground === "floor") expect(f.hip.y, name).toBeCloseTo(FLOOR_Y - 6, 6);
        if (ground === "floor-shoulder") expect(f.neck.y, name).toBeCloseTo(FLOOR_Y - 6, 6);
      }
    }
  });

  it("show a move as two frames that actually differ, and a hold as one", () => {
    for (const [name, pose] of poseEntries) {
      if (pose.frames.length === 1) continue;
      const [a, b] = pose.frames.map((frame) => layoutFigure(frame, pose.ground));
      const moved = Math.max(dist(a.wrist, b.wrist), dist(a.knee, b.knee), dist(a.head, b.head), dist(a.ankle, b.ankle));
      expect(moved, name).toBeGreaterThan(4);
    }
  });
});

describe("workout guide", () => {
  const exercises = BODY_PARTS.flatMap((p) => p.exercises);

  it("has every body part once, each with at least three exercises", () => {
    expect(BODY_PARTS.map((p) => p.id)).toEqual([...BODY_PART_IDS]);
    for (const part of BODY_PARTS) expect(part.exercises.length, part.id).toBeGreaterThanOrEqual(3);
  });

  it("gives every exercise a unique id, steps, a tip and the muscles it works", () => {
    expect(new Set(exercises.map((e) => e.id)).size).toBe(exercises.length);
    for (const e of exercises) {
      expect(e.steps.length, e.id).toBeGreaterThanOrEqual(3);
      expect(e.tip.length, e.id).toBeGreaterThan(10);
      expect(e.primary.length, e.id).toBeGreaterThan(0);
      for (const m of [...e.primary, ...e.secondary]) expect(MUSCLES, `${e.id}: ${m}`).toContain(m);
      expect(e.primary.filter((m) => e.secondary.includes(m)), e.id).toEqual([]);
      if (e.pose) expect(Object.keys(POSES), e.id).toContain(e.pose);
    }
  });

  it("covers every muscle on the body map as the main muscle of some exercise, and labels it", () => {
    for (const m of MUSCLES) {
      expect(MUSCLE_LABEL[m], m).toBeTruthy();
      expect(exercises.some((e) => e.primary.includes(m)), `no exercise works ${m} first`).toBe(true);
      expect(bodyPartOf(PART_OF_MUSCLE[m]), `${m} opens a body part`).toBeDefined();
    }
  });

  it("lists, for each body part, muscles that its own exercises work", () => {
    for (const part of BODY_PARTS) {
      const worked = new Set(part.exercises.flatMap((e) => [...e.primary, ...e.secondary]));
      for (const m of part.muscles) expect(worked.has(m), `${part.id} lists ${m} but no exercise works it`).toBe(true);
    }
  });

  it("builds sample weeks only from body parts that exist", () => {
    for (const program of PROGRAMS) {
      expect(program.days.length, program.id).toBeGreaterThan(1);
      for (const day of program.days) for (const part of day.parts) expect(bodyPartOf(part), `${program.id} ${day.day}`).toBeDefined();
    }
  });
});
