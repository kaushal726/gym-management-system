import { useState } from "react";
import { PiArrowSquareOutBold, PiArrowCounterClockwiseBold, PiPlayFill } from "react-icons/pi";
import { WORKOUT_VIDEOS } from "../../../../shared/workout-videos.ts";
import type { Exercise } from "../../../../shared/workouts.ts";
import { Button } from "../../components/ui/Button.tsx";

/** Mount only the selected exercise's player. Unmounting stops playback on tab/exercise changes. */
export function ExerciseVideo({ exercise, onShowSteps }: { exercise: Exercise; onShowSteps: () => void }) {
  const video = WORKOUT_VIDEOS[exercise.id];
  const [attempt, setAttempt] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);

  if (!video) return (
    <section className="wk-video-empty">
      <PiPlayFill aria-hidden />
      <h2>A demonstration is coming soon</h2>
      <p>Use the step-by-step guide for {exercise.name.toLowerCase()}.</p>
      <Button onClick={onShowSteps}>Show steps</Button>
    </section>
  );

  return (
    <section className="wk-watch" aria-label={`${exercise.name} video demonstration`}>
      <div className="wk-watch__heading">
        <span><PiPlayFill aria-hidden /> Watch the technique</span>
        <Button size="sm" variant="ghost" onClick={onShowSteps}>Read steps</Button>
      </div>
      <div className="wk-watch__stage">
        <iframe
          key={`${video.videoId}-${attempt}`}
          src={`https://www.youtube-nocookie.com/embed/${video.videoId}?playsinline=1&rel=0`}
          title={`${exercise.name} — ${video.title} by ${video.channel}`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
      <div className="wk-watch__caption">
        <span title={video.title}>Demonstration by <strong>{video.channel}</strong></span>
        <button type="button" className="wk-watch__help-toggle" aria-expanded={helpOpen} aria-controls="video-playback-help" onClick={() => setHelpOpen(open => !open)}>Video not playing?</button>
      </div>
      {helpOpen && <div className="wk-watch__help" id="video-playback-help">
        <p>YouTube may restrict a video or your connection may block playback. Try reloading, or watch this same video on YouTube.</p>
        <div>
          <Button size="sm" icon={<PiArrowCounterClockwiseBold aria-hidden />} onClick={() => setAttempt(n => n + 1)}>Reload video</Button>
          <a className="btn btn--ghost btn--sm" href={`https://www.youtube.com/watch?v=${video.videoId}`} target="_blank" rel="noopener noreferrer">Open YouTube <PiArrowSquareOutBold aria-hidden /></a>
        </div>
      </div>}
    </section>
  );
}
