import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BODY_PARTS } from "../shared/workouts.ts";
import { WORKOUT_VIDEOS } from "../shared/workout-videos.ts";
import { ExerciseVideo } from "../web/src/features/workouts/ExerciseVideo.tsx";

const exercises = BODY_PARTS.flatMap(part => part.exercises);

describe("workout video coverage", () => {
  it("has an exercise-specific video and creator credit for every exercise, with no orphan mappings", () => {
    expect(Object.keys(WORKOUT_VIDEOS).sort()).toEqual(exercises.map(e => e.id).sort());
    for (const exercise of exercises) {
      const video = WORKOUT_VIDEOS[exercise.id];
      expect(video?.videoId, exercise.id).toMatch(/^[a-zA-Z0-9_-]{11}$/);
      expect(video?.channel.trim(), exercise.id).toBeTruthy();
      expect(video?.title.trim(), exercise.id).toBeTruthy();
    }
  });

  it("renders only the selected demonstration with inline playback and a referrer policy", () => {
    for (const exercise of [exercises[0], exercises[1]]) {
      const html = renderToStaticMarkup(createElement(ExerciseVideo, { exercise, onShowSteps: () => {} }));
      expect(html.match(/<iframe/g)).toHaveLength(1);
      expect(html).toContain(`youtube-nocookie.com/embed/${WORKOUT_VIDEOS[exercise.id]!.videoId}?playsinline=1`);
      expect(html).toContain('referrerPolicy="strict-origin-when-cross-origin"');
      expect(html).toContain('allowFullScreen=""');
      expect(html).not.toContain('autoplay=1');
      expect(html).not.toContain('/results?');
    }
  });

  it("offers steps instead of a broken player for a future exercise without a video", () => {
    const html = renderToStaticMarkup(createElement(ExerciseVideo, { exercise: { ...exercises[0], id: "unmapped-exercise" }, onShowSteps: () => {} }));
    expect(html).not.toContain('<iframe');
    expect(html).toContain('Show steps');
  });
});
