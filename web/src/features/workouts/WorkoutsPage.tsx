import { useEffect, useState } from "react";
import { PiBarbellBold, PiCheckBold, PiClockBold, PiFireBold, PiPlayFill, PiMagnifyingGlassBold, PiArrowSquareOutBold, PiPauseFill } from "react-icons/pi";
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
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("All muscles");
  const [programId, setProgramId] = useState(PROGRAMS[0].id);
  const program = PROGRAMS.find(p => p.id === programId)!;
  const groups: Record<string, string[]> = { "All muscles": [], "Upper body": ["chest", "back", "shoulders", "biceps", "triceps", "forearms"], "Lower body": ["glutes", "quads", "hamstrings", "calves"], "Core & cardio": ["core", "cardio"] };
  const visible = BODY_PARTS.filter(p => (!groups[group].length || groups[group].includes(p.id)) && `${p.name} ${p.exercises.map(e => `${e.name} ${e.equipment}`).join(" ")}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <NarrowLayout title="Workouts" wide><div className="wk">
    <header className="wk-heading"><div><span className="wk-eyebrow">YOUR TRAINING SPACE</span><h1>Make every rep count.</h1><p className="muted">A little guidance. A stronger you.</p></div><span className="wk-badge"><PiBarbellBold aria-hidden /> {total} exercise guides</span></header>
    <section className="wk-hero">
      <div className="wk-hero__copy"><span className="wk-eyebrow"><PiFireBold aria-hidden /> BUILD YOUR FOUNDATION</span><h2>Show up.<br />Find your strong.</h2><p>Know what to train and how to move. Explore visual exercise guides and build a routine that fits your week.</p><a className="wk-cta" href="#workout-library">Explore exercises <PiBarbellBold aria-hidden /></a><div className="wk-hero__meta"><span>12 muscle groups</span><span>3 sample routines</span><span>Your pace</span></div></div>
      <div className="wk-hero__art"><div className="wk-orbit" /><MuscleArt /><span className="wk-art-label"><PiCheckBold aria-hidden /> FORM FIRST. ALWAYS.</span></div>
    </section>
    <section className="wk-routines" aria-labelledby="routine-heading"><div className="wk-section-head"><div><span className="wk-eyebrow">A LITTLE STRUCTURE</span><h2 id="routine-heading">Find your weekly rhythm</h2></div><label className="wk-select">Sample routine<select value={programId} onChange={e => setProgramId(e.target.value)}>{PROGRAMS.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label></div><p className="muted">{program.blurb} Choose exercises from each focus area below.</p><div className="wk-plan-days">{program.days.map(d => <article className="wk-plan-day" key={d.day}><span className="wk-eyebrow">{d.day}</span><h3>{d.focus}</h3><div className="wk-tags">{d.parts.map(id => <Link key={id} href={`/workouts/${id}`}>{bodyPartOf(id)?.name}</Link>)}</div></article>)}</div></section>
    <section id="workout-library" aria-labelledby="library-heading"><div className="wk-section-head"><div><span className="wk-eyebrow">MOVE WITH PURPOSE</span><h2 id="library-heading">What are we training?</h2></div><label className="wk-search"><PiMagnifyingGlassBold aria-hidden /><input aria-label="Search muscles, exercises or equipment" placeholder="Search muscles or exercises" value={query} onChange={e => setQuery(e.target.value)} type="search" /></label></div><div className="wk-filters" aria-label="Filter muscle groups">{Object.keys(groups).map(g => <button key={g} type="button" aria-pressed={group === g} onClick={() => setGroup(g)}>{g}</button>)}</div><div className="wk-library">{visible.map(p => <Link className="wk-muscle-card" href={`/workouts/${p.id}`} key={p.id}><div className="wk-muscle-card__art">{p.id === "cardio" ? <PiPersonCardio /> : <MuscleArt part={p.id} back={p.view === "back"} />}</div><div><span className="wk-eyebrow">{p.exercises.length} EXERCISES</span><h3>{p.name}</h3><p>{p.blurb}</p><span className="wk-card-link">Explore guides <PiPlayFill aria-hidden /></span></div></Link>)}</div>{!visible.length && <div className="wk-no-results"><h3>No matching exercises</h3><p>Try a muscle name or equipment like “dumbbells”.</p><Button onClick={() => { setQuery(""); setGroup("All muscles"); }}>Clear filters</Button></div>}</section>
    <section className="wk-basics"><div><span className="wk-eyebrow">THE GOOD HABITS</span><h2>Train smart.<br />Keep showing up.</h2><p className="muted">Small details make better sessions.</p></div><div className="wk-advice">{TRAIN_SMART.map(r => <details key={r.title}><summary>{r.title}</summary><p>{r.text}</p></details>)}</div></section><p className="wk__note">{NOTE}</p>
  </div></NarrowLayout>;
}

function PiPersonCardio() {
  return <svg className="wk-anatomy" viewBox="0 0 180 260" role="img" aria-label="Running illustration"><circle cx="112" cy="50" r="15" fill="var(--accent)" /><g fill="none" stroke="var(--accent)" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round"><path d="M101 80L83 126 117 161 105 208M83 126L64 169 30 175M97 88L124 113 148 97M92 87L66 81 45 110" /></g><path d="M22 224H149M20 141H48M24 64H64" stroke="var(--border-strong)" strokeWidth="3" /></svg>;
}

function PartView({ part }: { part: BodyPart }) {
  const [selected, setSelected] = useState(part.exercises[0].id);
  const [done, setDone] = useState<string[]>([]);
  const exercise = part.exercises.find(e => e.id === selected)!;
  return <NarrowLayout title={part.name} wide back={{ href: "/workouts", label: "Workouts" }}><div className="wk">
    <Link className="wk-back" href="/workouts">All workouts / {part.name}</Link>
    <header className="wk-part-header"><div><span className="wk-eyebrow">YOUR EXERCISE GUIDE</span><h1>{part.name}</h1><p>{part.blurb}</p><div className="wk-tags"><span>{part.exercises.length} exercises</span><span>Technique & form</span><span>At your pace</span></div></div>{part.id === "cardio" ? <PiPersonCardio /> : <MuscleArt part={part.id} back={part.view === "back"} />}</header>
    <div className="wk-workspace"><aside className="wk-exercise-nav"><div className="wk-section-head"><h2>Exercise library</h2><span>{done.length}/{part.exercises.length}</span></div><p className="muted">Choose a move to learn. Check off the ones you finish this visit.</p><progress aria-label="Exercises completed this visit" value={done.length} max={part.exercises.length} />{part.exercises.map((e, i) => <button type="button" className="wk-exercise-choice" aria-pressed={selected === e.id} key={e.id} onClick={() => setSelected(e.id)}><span className="wk-choice-number">{done.includes(e.id) ? <PiCheckBold aria-label="Completed" /> : String(i + 1).padStart(2, "0")}</span><span><strong>{e.name}</strong><small>{e.sets} · {e.equipment}</small></span><PiPlayFill aria-hidden /></button>)}<RestTimer /></aside>
    <article className="wk-exercise-detail" key={exercise.id}><ExerciseBody exercise={exercise} part={part} /><div className="wk-complete"><Button variant={done.includes(exercise.id) ? "secondary" : "primary"} icon={<PiCheckBold />} onClick={() => setDone(d => d.includes(exercise.id) ? d.filter(id => id !== exercise.id) : [...d, exercise.id])}>{done.includes(exercise.id) ? "Completed · Undo" : "Mark exercise complete"}</Button><span role="status">{done.length === part.exercises.length ? "Nice work! All exercises checked off." : "Progress is kept for this visit."}</span></div></article></div><p className="wk__note">{NOTE}</p>
  </div></NarrowLayout>;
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
  return <section className="wk-timer" aria-label="Rest timer"><span className="wk-eyebrow"><PiClockBold aria-hidden /> TAKE A BREATHER</span><div className="wk-timer__time" role="timer" aria-label={`${remaining} seconds remaining`}>{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, "0")}</div><div className="wk-filters">{[45, 60, 90, 120].map(s => <button type="button" key={s} aria-pressed={duration === s} onClick={() => { setDuration(s); setRemaining(s); setDeadline(null); }}>{s}s</button>)}</div><div className="wk-timer__actions"><Button icon={deadline ? <PiPauseFill /> : <PiPlayFill />} onClick={() => { if (deadline) { setRemaining(Math.max(0, Math.ceil((deadline - Date.now()) / 1000))); setDeadline(null); } else { const start = remaining || duration; setRemaining(start); setDeadline(Date.now() + start * 1000); } }}>{deadline ? "Pause" : remaining === 0 ? "Restart" : "Start"}</Button><Button variant="ghost" onClick={() => { setRemaining(duration); setDeadline(null); }}>Reset</Button></div><p role="status">{remaining === 0 ? "Rest finished. Ready when you are." : "Adjust rest to your exercise and effort."}</p></section>;
}

function ExerciseBody({ exercise: e, part }: { exercise: Exercise; part: BodyPart }) {
  return <><header className="wk-detail-heading"><span className="wk-eyebrow">{e.level} · {e.equipment}</span><h2>{e.name}</h2><div className="wk-prescription"><PiBarbellBold aria-hidden /><strong>{e.sets}</strong><span>Suggested sets & reps / time</span></div></header><div className="wk-demo"><div className="wk-demo__label"><span className="wk-eyebrow">{e.pose ? "MOVEMENT BREAKDOWN" : "MUSCLE FOCUS"}</span><span>Illustrated guide</span></div>{e.pose ? <PoseStrip pose={POSES[e.pose]} name={e.name} /> : <div className="wk-demo__fallback"><MuscleArt part={part.id} back={part.view === "back"} /><p>Follow the steps below for setup and technique.<br />Find a video for a full movement demonstration.</p></div>}</div><a className="wk-video-link" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${e.name} proper form exercise tutorial`)}`} target="_blank" rel="noopener noreferrer"><span className="wk-video-icon"><PiPlayFill aria-hidden /></span><span><strong>Find video demonstrations</strong><small>Search {e.name} on YouTube · opens a new tab</small></span><PiArrowSquareOutBold aria-hidden /></a><section className="wk-instructions"><h3>How to do it</h3><ol className="wk-steps">{e.steps.map(s => <li key={s}>{s}</li>)}</ol></section><aside className="wk-tip"><PiBarbellBold aria-hidden /><div><strong>Form cue</strong><p>{e.tip}</p></div></aside><div className="wk-muscles"><span className="wk-eyebrow">WHERE YOU’LL FEEL IT</span><div className="wk-tags">{e.primary.map(m => <span key={m}>{MUSCLE_LABEL[m]}</span>)}</div>{e.secondary.length > 0 && <p className="muted">Also works: {e.secondary.map(m => MUSCLE_LABEL[m]).join(", ")}</p>}</div></>;
}
