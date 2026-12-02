import { useEffect, useRef, useState } from "react";
import { PiBarbellBold, PiCheckBold, PiClockBold, PiPlayFill, PiMagnifyingGlassBold, PiArrowSquareOutBold, PiPauseFill } from "react-icons/pi";
import { BODY_PARTS, MUSCLE_LABEL, POSES, PROGRAMS, TRAIN_SMART, bodyPartOf, type BodyPart, type Exercise } from "../../../../shared/workouts.ts";
import { Link } from "../../lib/router.tsx";
import { NarrowLayout } from "../../components/layout/NarrowLayout.tsx";
import { EmptyState } from "../../components/ui/Feedback.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { PoseStrip } from "./PoseStrip.tsx";
import { MuscleArt } from "./MuscleArt.tsx";

const NOTE = "Learn at your own pace. These are general exercise guides, not a personalized prescription. Ask a qualified trainer to check unfamiliar movements and stop if you feel pain.";
const total = BODY_PARTS.reduce((n, p) => n + p.exercises.length, 0);

export function WorkoutsPage({ part }: { part?: string }) {
  if (!part) return <WorkoutsHome />;
  const found = bodyPartOf(part);
  if (!found) return <NarrowLayout title="Workouts" back={{ href: "/workouts", label: "Workouts" }}><EmptyState art="lost" title="We couldn't find that body part" text="Pick one from the workout library." /><Link href="/workouts">Browse workouts</Link></NarrowLayout>;
  return <PartView key={found.id} part={found} />;
}

function WorkoutsHome() {
  const [homeView, setHomeView] = useState("Exercises");
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("All muscles");
  const [programId, setProgramId] = useState(PROGRAMS[0].id);
  const program = PROGRAMS.find(p => p.id === programId)!;
  const groups: Record<string, string[]> = { "All muscles": [], "Upper body": ["chest", "back", "shoulders", "biceps", "triceps", "forearms"], "Lower body": ["glutes", "quads", "hamstrings", "calves"], "Core & cardio": ["core", "cardio"] };
  const visible = BODY_PARTS.filter(p => (!groups[group].length || groups[group].includes(p.id)) && `${p.name} ${p.exercises.map(e => `${e.name} ${e.equipment}`).join(" ")}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <NarrowLayout title="Workouts" wide><div className="wk">
    <header className="wk-heading"><div><span className="wk-eyebrow">YOUR TRAINING SPACE</span><h1>Make every rep count.</h1><p className="muted">A little guidance. A stronger you.</p></div><span className="wk-badge"><PiBarbellBold aria-hidden /> {total} exercise guides</span></header>
    <div className="wk-home-tabs" aria-label="Workout sections">{["Exercises", "Weekly routines", "Training tips"].map(view => <button type="button" key={view} aria-pressed={homeView === view} onClick={() => setHomeView(view)}>{view}</button>)}</div>
    {homeView === "Weekly routines" &&     <section className="wk-routines" aria-labelledby="routine-heading"><div className="wk-section-head"><div><span className="wk-eyebrow">A LITTLE STRUCTURE</span><h2 id="routine-heading">Find your weekly rhythm</h2></div><label className="wk-select">Sample routine<select value={programId} onChange={e => setProgramId(e.target.value)}>{PROGRAMS.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label></div><p className="muted">{program.blurb} Choose exercises from each focus area below.</p><div className="wk-plan-days">{program.days.map(d => <article className="wk-plan-day" key={d.day}><span className="wk-eyebrow">{d.day}</span><h3>{d.focus}</h3><div className="wk-tags">{d.parts.map(id => <Link key={id} href={`/workouts/${id}`}>{bodyPartOf(id)?.name}</Link>)}</div></article>)}</div></section>}
    {homeView === "Exercises" && <section id="workout-library" aria-labelledby="library-heading"><div className="wk-section-head"><div><span className="wk-eyebrow">MOVE WITH PURPOSE</span><h2 id="library-heading">What are we training?</h2></div><label className="wk-search"><PiMagnifyingGlassBold aria-hidden /><input aria-label="Search muscles, exercises or equipment" placeholder="Search muscles or exercises" value={query} onChange={e => setQuery(e.target.value)} type="search" /></label></div><div className="wk-filters" aria-label="Filter muscle groups">{Object.keys(groups).map(g => <button key={g} type="button" aria-pressed={group === g} onClick={() => setGroup(g)}>{g}</button>)}</div><div className="wk-library">{visible.map(p => <Link className="wk-muscle-card" href={`/workouts/${p.id}`} key={p.id}><div className="wk-muscle-card__art">{p.id === "cardio" ? <PiPersonCardio /> : <MuscleArt part={p.id} back={p.view === "back"} />}</div><div><span className="wk-eyebrow">{p.exercises.length} EXERCISES</span><h3>{p.name}</h3><p>{p.blurb}</p><span className="wk-card-link">Explore guides <PiPlayFill aria-hidden /></span></div></Link>)}</div>{!visible.length && <div className="wk-no-results"><h3>No matching exercises</h3><p>Try a muscle name or equipment like “dumbbells”.</p><Button onClick={() => { setQuery(""); setGroup("All muscles"); }}>Clear filters</Button></div>}</section>}
    {homeView === "Training tips" && <section className="wk-basics"><div><span className="wk-eyebrow">THE GOOD HABITS</span><h2>Train smart.<br />Keep showing up.</h2><p className="muted">Small details make better sessions.</p></div><div className="wk-advice">{TRAIN_SMART.map(r => <details key={r.title}><summary>{r.title}</summary><p>{r.text}</p></details>)}</div></section>}<p className="wk__note">{NOTE}</p>
  </div></NarrowLayout>;
}

function PiPersonCardio() {
  return <svg className="wk-anatomy" viewBox="0 0 180 260" role="img" aria-label="Running illustration"><circle cx="112" cy="50" r="15" fill="var(--accent)" /><g fill="none" stroke="var(--accent)" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round"><path d="M101 80L83 126 117 161 105 208M83 126L64 169 30 175M97 88L124 113 148 97M92 87L66 81 45 110" /></g><path d="M22 224H149M20 141H48M24 64H64" stroke="var(--border-strong)" strokeWidth="3" /></svg>;
}

type GuideView = "Movement" | "Steps" | "Video" | "Details";

function PartView({ part }: { part: BodyPart }) {
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState<string[]>([]);
  const [view, setView] = useState<GuideView>("Movement");
  const [step, setStep] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  const exercise = part.exercises[index];

  const chooseExercise = (next: number) => {
    setIndex(next);
    setStep(0);
    setView("Movement");
  };
  useEffect(() => {
    panel.current?.scrollTo({ top: 0 });
  }, [index, view, step]);

  return (
    <main className="wk wk-player" aria-label={`${part.name} workout guide`}>
      <header className="wk-player__header">
        <Link className="wk-back" href="/workouts">Close workout</Link>
        <strong>{part.name}</strong>
        <span role="status">{done.length}/{part.exercises.length} completed</span>
      </header>
      <div className="wk-player__exercise">
        <label htmlFor="workout-exercise">Exercise {index + 1} of {part.exercises.length}</label>
        <select id="workout-exercise" value={index} onChange={event => chooseExercise(Number(event.target.value))}>
          {part.exercises.map((e, i) => <option value={i} key={e.id}>{done.includes(e.id) ? "✓ " : ""}{e.name}</option>)}
        </select>
        <p><strong>{exercise.sets}</strong><span>{exercise.equipment} · {exercise.level}</span></p>
      </div>
      <nav className="wk-player__tabs" aria-label="Exercise guide sections">
        {(["Movement", "Steps", "Video", "Details"] as const).map(tab => (
          <button type="button" key={tab} aria-pressed={view === tab} aria-controls="workout-guide-panel" onClick={() => setView(tab)}>{tab}</button>
        ))}
      </nav>
      <div className="wk-player__panel" id="workout-guide-panel" ref={panel} role="region" aria-label={`${exercise.name}: ${view}`} tabIndex={0}>
        <ExerciseBody key={exercise.id} exercise={exercise} part={part} view={view} step={step} onStep={setStep} />
      </div>
      <div className="wk-player__dock">
        <RestTimer />
        <div className="wk-player__navigation">
          <Button disabled={index === 0} onClick={() => chooseExercise(index - 1)}>Previous</Button>
          <Button variant={done.includes(exercise.id) ? "secondary" : "primary"} icon={<PiCheckBold aria-hidden />} aria-pressed={done.includes(exercise.id)} onClick={() => setDone(d => d.includes(exercise.id) ? d.filter(id => id !== exercise.id) : [...d, exercise.id])}>
            {done.includes(exercise.id) ? "Done · Undo" : "Mark done"}
          </Button>
          <Button disabled={index === part.exercises.length - 1} onClick={() => chooseExercise(index + 1)}>Next</Button>
        </div>
        <p className="wk-player__up-next" role="status">{index < part.exercises.length - 1 ? `Up next: ${part.exercises[index + 1].name}` : "Last exercise in this guide"} · Progress saved for this visit</p>
      </div>
    </main>
  );
}

function RestTimer() {
  const [duration, setDuration] = useState(60);
  const [remaining, setRemaining] = useState(60);
  const [deadline, setDeadline] = useState<number | null>(null);
  useEffect(() => {
    if (deadline === null) return;
    const tick = () => { const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000)); setRemaining(left); if (!left) setDeadline(null); };
    tick(); const timer = window.setInterval(tick, 250); return () => window.clearInterval(timer);
  }, [deadline]);
  return <section className="wk-timer-bar" aria-label="Rest timer">
    <label><PiClockBold aria-hidden /><span className="sr-only">Rest duration</span><select aria-label="Rest duration" value={duration} onChange={event => { const seconds = Number(event.target.value); setDuration(seconds); setRemaining(seconds); setDeadline(null); }}>{[45, 60, 90, 120].map(seconds => <option key={seconds} value={seconds}>{seconds}s rest</option>)}</select></label>
    <strong role="timer" aria-label={`${remaining} seconds remaining`}>{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, "0")}</strong>
    <Button size="sm" icon={deadline ? <PiPauseFill aria-hidden /> : <PiPlayFill aria-hidden />} onClick={() => {
      if (deadline) { setRemaining(Math.max(0, Math.ceil((deadline - Date.now()) / 1000))); setDeadline(null); }
      else { const start = remaining || duration; setRemaining(start); setDeadline(Date.now() + start * 1000); }
    }}>{deadline ? "Pause" : remaining === 0 ? "Restart" : "Start rest"}</Button>
    <Button size="sm" variant="ghost" onClick={() => { setRemaining(duration); setDeadline(null); }}>Reset</Button>
    <span className="sr-only" role="status">{remaining === 0 ? "Rest finished. Ready when you are." : ""}</span>
  </section>;
}

function ExerciseBody({ exercise: e, part, view, step, onStep }: {
  exercise: Exercise;
  part: BodyPart;
  view: GuideView;
  step: number;
  onStep: (step: number) => void;
}) {
  if (view === "Movement") return <div className="wk-player__movement">
    {e.pose ? <PoseStrip pose={POSES[e.pose]} name={e.name} /> : <div className="wk-player__no-pose"><MuscleArt part={part.id} back={part.view === "back"} /><p>Muscle focus illustration. Open Steps for technique or Video to find a demonstration.</p></div>}
    <aside className="wk-tip"><PiBarbellBold aria-hidden /><div><strong>Form cue</strong><p>{e.tip}</p></div></aside>
  </div>;
  if (view === "Steps") return <section className="wk-step-reader">
    <span className="wk-eyebrow">STEP {step + 1} OF {e.steps.length}</span>
    <h2>{e.steps[step]}</h2>
    <div className="wk-step-reader__controls">
      <Button disabled={step === 0} onClick={() => onStep(step - 1)}>Previous step</Button>
      <Button variant="primary" disabled={step === e.steps.length - 1} onClick={() => onStep(step + 1)}>Next step</Button>
    </div>
  </section>;
  if (view === "Video") return <section className="wk-player__video">
    <PiPlayFill aria-hidden />
    <h2>See {e.name.toLowerCase()} in action</h2>
    <p>Find technique demonstrations on YouTube. Videos open in a new tab so your workout stays here.</p>
    <a className="btn btn--primary" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${e.name} proper form exercise tutorial`)}`} target="_blank" rel="noopener noreferrer">Find videos <PiArrowSquareOutBold aria-hidden /></a>
    <small>Search results are not reviewed by GymDesk.</small>
  </section>;
  return <section className="wk-player__details">
    <h2>Know your movement</h2>
    <div className="wk-muscles"><span className="wk-eyebrow">PRIMARY MUSCLES</span><div className="wk-tags">{e.primary.map(m => <span key={m}>{MUSCLE_LABEL[m]}</span>)}</div>{e.secondary.length > 0 && <p>Also works: {e.secondary.map(m => MUSCLE_LABEL[m]).join(", ")}</p>}</div>
    <p>{NOTE}</p>
  </section>;
}
