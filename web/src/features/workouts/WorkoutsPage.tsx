/* /workouts and /workouts/:part — the workout guide a member sees: every body part, how to train it with pictures,
 * and a few sample weeks. Everything is drawn from shared/workouts.ts, so nothing is uploaded or fetched. */
import { PiBarbellBold, PiCaretRightBold } from "react-icons/pi";
import { BODY_PARTS, MUSCLE_LABEL, POSES, PROGRAMS, TRAIN_SMART, bodyPartOf, type BodyPart, type Exercise } from "../../../../shared/workouts.ts";
import { Link } from "../../lib/router.tsx";
import { NarrowLayout } from "../../components/layout/NarrowLayout.tsx";
import { CollapseCard } from "../../components/ui/CollapseCard.tsx";
import { EmptyState } from "../../components/ui/Feedback.tsx";
import { PoseStrip } from "./PoseStrip.tsx";

const NOTE = "General guidance, not medical advice. If you are new, ask your trainer to check your form, and stop if something hurts.";

export function WorkoutsPage({ part }: { part?: string }) {
  if (!part) return <WorkoutsHome />;
  const found = bodyPartOf(part);
  if (!found) {
    return (
      <NarrowLayout title="Workouts" back={{ href: "/workouts", label: "Workouts" }}>
        <EmptyState art="lost" title="We couldn't find that body part" text="Pick one from the list." />
      </NarrowLayout>
    );
  }
  return <PartView part={found} />;
}

function WorkoutsHome() {
  return (
    <NarrowLayout title="Workouts" wide>
      <div className="wk">
        <div>
          <h1>Workouts</h1>
          <p className="muted">Pick a body part to see how to train it.</p>
        </div>
        <ul className="wk-list">
          {BODY_PARTS.map((p) => (
            <li key={p.id}>
              <Link href={`/workouts/${p.id}`} className="wk-row">
                <span className="wk-row__text">
                  <span className="wk-row__name">{p.name}</span>
                  <span className="wk-row__count">{p.exercises.length} exercises</span>
                </span>
                <PiCaretRightBold aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
        <CollapseCard title="Train smart" summary="Warm-up, reps, rest and more">
          <dl className="wk-smart">
            {TRAIN_SMART.map((r) => (
              <div key={r.title}>
                <dt>{r.title}</dt>
                <dd>{r.text}</dd>
              </div>
            ))}
          </dl>
        </CollapseCard>
        <CollapseCard title="Weekly plans" summary="Ready-made weeks to follow">
          <div className="wk-plans">
            {PROGRAMS.map((program) => (
              <div key={program.id}>
                <h3>{program.name}</h3>
                <p className="muted">{program.blurb}</p>
                <ul className="wk-days">
                  {program.days.map((d) => (
                    <li key={d.day} className="wk-day">
                      <span className="wk-day__name">{d.day}</span>
                      <span>{d.parts.map((id) => bodyPartOf(id)?.name).join(" + ")}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </CollapseCard>
        <p className="muted wk__note">{NOTE}</p>
      </div>
    </NarrowLayout>
  );
}

function PartView({ part }: { part: BodyPart }) {
  return (
    <NarrowLayout title={part.name} wide back={{ href: "/workouts", label: "Workouts" }}>
      <div className="wk">
        <div>
          <h1>{part.name}</h1>
          <p className="muted">{part.blurb}</p>
        </div>
        <section className="wk__section" aria-label="Exercises">
          {part.exercises.map((e, i) => (
            <CollapseCard key={e.id} title={e.name} summary={`${e.sets} · ${e.equipment}`} defaultOpen={i === 0} bodyClassName="wk-ex">
              <ExerciseBody exercise={e} />
            </CollapseCard>
          ))}
        </section>
        <p className="muted wk__note">{NOTE}</p>
      </div>
    </NarrowLayout>
  );
}

function ExerciseBody({ exercise: e }: { exercise: Exercise }) {
  const names = (ids: Exercise["primary"]) => ids.map((m) => MUSCLE_LABEL[m]).join(", ");
  return (
    <>
      {e.pose && <PoseStrip pose={POSES[e.pose]} name={e.name} />}
      <p className="wk-works">
        <b>Works:</b> {names(e.primary)}
        {e.secondary.length > 0 && (
          <>
            <br />
            <span className="muted">Also: {names(e.secondary)}</span>
          </>
        )}
      </p>
      <ol className="wk-steps">
        {e.steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      <p className="wk-tip">
        <PiBarbellBold aria-hidden />
        <span>{e.tip}</span>
      </p>
    </>
  );
}
