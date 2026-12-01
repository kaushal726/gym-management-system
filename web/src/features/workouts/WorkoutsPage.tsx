/* /workouts and /workouts/:part — the workout guide a member sees: a body map to tap, every body part, how to train it with
 * pictures, and a few sample weeks. Everything is drawn from shared/workouts.ts, so nothing is uploaded or fetched. */
import { PiBarbellBold, PiCalendarCheckBold } from "react-icons/pi";
import { BODY_PARTS, MUSCLE_LABEL, PART_OF_MUSCLE, POSES, PROGRAMS, bodyPartOf, type BodyPart, type Exercise } from "../../../../shared/workouts.ts";
import { Link, navigate } from "../../lib/router.tsx";
import { NarrowLayout } from "../../components/layout/NarrowLayout.tsx";
import { CollapseCard } from "../../components/ui/CollapseCard.tsx";
import { Badge, EmptyState } from "../../components/ui/Feedback.tsx";
import { BodyMap, viewFor } from "./BodyMap.tsx";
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
        <section className="card card--pad wk__intro">
          <div>
            <h1>Workouts</h1>
            <p className="muted">Tap a muscle to see how to train it, step by step.</p>
          </div>
          <BodyMap size="lg" label="Tap a muscle to open its exercises" onSelect={(m) => navigate(`/workouts/${PART_OF_MUSCLE[m]}`)} />
        </section>

        <section className="wk__section" aria-labelledby="wk-parts">
          <h2 id="wk-parts" className="section__title">
            Body parts
          </h2>
          <div className="wk-grid">
            {BODY_PARTS.map((p) => (
              <Link key={p.id} href={`/workouts/${p.id}`} className="wk-part">
                <BodyMap size="sm" view={p.view} primary={p.muscles} label={`${p.name} on the body map`} />
                <span className="wk-part__name">{p.name}</span>
                <span className="wk-part__count">{p.exercises.length} exercises</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="wk__section" aria-labelledby="wk-weeks">
          <h2 id="wk-weeks" className="section__title">
            Sample weeks
          </h2>
          <div className="wk-programs">
            {PROGRAMS.map((program) => (
              <article key={program.id} className="card card--pad wk-program">
                <div className="wk-program__head">
                  <PiCalendarCheckBold aria-hidden />
                  <div>
                    <h3>{program.name}</h3>
                    <p className="muted">{program.blurb}</p>
                  </div>
                </div>
                <ul className="wk-days">
                  {program.days.map((d) => (
                    <li key={d.day} className="wk-day">
                      <span className="wk-day__name">{d.day}</span>
                      <span className="wk-day__body">
                        <span className="wk-day__focus">{d.focus}</span>
                        <span className="wk-day__parts">
                          {d.parts.map((id) => (
                            <Link key={id} href={`/workouts/${id}`} className="chip">
                              {bodyPartOf(id)?.name}
                            </Link>
                          ))}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>
        <p className="muted wk__note">{NOTE}</p>
      </div>
    </NarrowLayout>
  );
}

function PartView({ part }: { part: BodyPart }) {
  return (
    <NarrowLayout title={part.name} wide back={{ href: "/workouts", label: "Workouts" }}>
      <div className="wk">
        <section className="card card--pad wk__intro">
          <div>
            <h1>{part.name}</h1>
            <p className="muted">{part.blurb}</p>
            <ul className="wk-muscles" aria-label="Muscles">
              {part.muscles.map((m) => (
                <li key={m}>
                  <Badge tone="accent">{MUSCLE_LABEL[m]}</Badge>
                </li>
              ))}
            </ul>
          </div>
          <BodyMap size="md" primary={part.muscles} label={`${part.name} on the body map`} />
        </section>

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
  return (
    <>
      <div className="wk-ex__meta">
        <Badge tone={e.level === "Beginner" ? "success" : "warning"}>{e.level}</Badge>
        <Badge>{e.equipment}</Badge>
        <Badge>{e.sets}</Badge>
      </div>
      {e.pose && <PoseStrip pose={POSES[e.pose]} name={e.name} />}
      <div className="wk-ex__muscles">
        <BodyMap size="sm" view={viewFor(e.primary)} primary={e.primary} secondary={e.secondary} label={`Muscles worked in ${e.name}`} />
        <dl className="wk-ex__legend">
          <dt>
            <span className="wk-key wk-key--primary" aria-hidden />
            Main
          </dt>
          <dd>{e.primary.map((m) => MUSCLE_LABEL[m]).join(", ")}</dd>
          {e.secondary.length > 0 && (
            <>
              <dt>
                <span className="wk-key wk-key--secondary" aria-hidden />
                Helps
              </dt>
              <dd>{e.secondary.map((m) => MUSCLE_LABEL[m]).join(", ")}</dd>
            </>
          )}
        </dl>
      </div>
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
