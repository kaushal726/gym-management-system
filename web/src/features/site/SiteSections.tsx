/* The middle of a gym's website: about the gym with its highlights, what it offers, and its plans. Each is one full screen. */
import { Fragment, type CSSProperties, type ReactNode } from "react";
import { PiArrowUpRightBold, PiCrownSimpleBold, PiStarFourFill } from "react-icons/pi";
import type { GymSitePage, SitePlan } from "../../../../shared/api.ts";
import { formatRupees } from "../../../../shared/money.ts";
import { planLength } from "../../lib/format.ts";
import { imageSource } from "./siteImage.ts";
import { Swiper } from "./Swiper.tsx";

export const revealDelay = (i: number) => ({ "--i": i }) as CSSProperties;

/** The small numbered label over every section heading: "01 About". */
export function SectionLabel({ index, children }: { index: number; children: ReactNode }) {
  return (
    <p className="gs-label" data-reveal>
      <span className="gs-label__no">{String(index).padStart(2, "0")}</span>
      <span className="gs-label__line" aria-hidden />
      {children}
    </p>
  );
}

/** Words drawn as an outline that fills with colour from left to right when they scroll into view. */
export function FillText({ text, className, as: Tag = "span" }: { text: string; className?: string; as?: "span" | "dd" }) {
  return (
    <Tag className={["gs-fill", className].filter(Boolean).join(" ")} data-text={text}>
      {text}
    </Tag>
  );
}

/** A heading whose every other word is drawn as an outline, like the gym's name at the top. */
function AltWords({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/\s+/)
        .filter(Boolean)
        .map((word, i) => (
          <Fragment key={`${word}-${i}`}>
            {i > 0 && " "}
            {i % 2 ? <span className="gs-outline">{word}</span> : word}
          </Fragment>
        ))}
    </>
  );
}

/** The about text with its first sentence set larger and brighter, so the paragraph reads like a magazine intro. */
function AboutText({ text }: { text: string }) {
  const match = text.match(/^(.+?[.!?])(\s+[\s\S]*)?$/);
  const first = match ? match[1] : text;
  const rest = match?.[2]?.trim() ?? "";
  return (
    <div className="gs-about__copy" data-reveal style={revealDelay(1)}>
      <p className="gs-about__intro">{first}</p>
      {rest && <p className="gs-about__rest">{rest}</p>}
    </div>
  );
}

export function SiteAbout({ page, index }: { page: GymSitePage; index: number }) {
  const { about } = page.site;
  const photo = imageSource(about.image, page.gym.id, "tall");
  return (
    <section className="gs-page gs-about" id="about" aria-labelledby="gs-about-h">
      <div className="gs-wrap gs-about__grid">
        <figure className="gs-about__art" data-reveal>
          <span className="gs-about__frame" aria-hidden />
          <img src={photo.src} srcSet={photo.srcSet} sizes="(min-width: 900px) 40vw, 90vw" alt="" loading="lazy" />
        </figure>
        <div className="gs-about__text">
          <SectionLabel index={index}>About</SectionLabel>
          <h2 id="gs-about-h" className="gs-h2 gs-about__title" data-reveal>
            <AltWords text={about.heading} />
          </h2>
          {about.text && <AboutText text={about.text} />}
        </div>
      </div>
      {about.stats.length > 0 && (
        <dl className="gs-wrap gs-stats">
          {about.stats.map((s, i) => (
            <div key={`${s.label}-${i}`} className="gs-stat" data-reveal style={revealDelay(i)}>
              <FillText as="dd" className="gs-stat__value" text={s.value} />
              <dt className="gs-stat__label">{s.label}</dt>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

/** What the gym offers as big outlined words over its photo: each line slides in from alternate sides. */
export function SiteFacilities({ page, index }: { page: GymSitePage; index: number }) {
  const { facilities } = page.site;
  if (facilities.items.length === 0) return null;
  const photo = imageSource(facilities.image, page.gym.id, "tall");
  return (
    <section className="gs-page gs-facilities" aria-labelledby="gs-fac-h">
      <img className="gs-facilities__bg" src={photo.src} srcSet={photo.srcSet} sizes="100vw" alt="" loading="lazy" />
      <div className="gs-facilities__scrim" aria-hidden />
      <div className="gs-wrap">
        <div className="gs-head">
          <SectionLabel index={index}>Facilities</SectionLabel>
          <h2 id="gs-fac-h" className="gs-h2" data-reveal>
            {facilities.heading}
          </h2>
          {facilities.text && (
            <p className="gs-lead" data-reveal style={revealDelay(1)}>
              {facilities.text}
            </p>
          )}
        </div>
        <ol className="gs-kinetic">
          {facilities.items.map((item, i) => (
            <li key={item} className="gs-kin" data-reveal data-side={i % 2 ? "right" : "left"} style={revealDelay(i % 3)}>
              <span className="gs-kin__no">{String(i + 1).padStart(2, "0")}</span>
              <span className="gs-kin__word">{item}</span>
              <PiStarFourFill className="gs-kin__star" aria-hidden />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** Rupees a month for a plan sold in months, to find the best value; plans sold in days are not compared. */
function perMonth(p: SitePlan): number | null {
  return p.durationMonths ? p.pricePaise / p.durationMonths : null;
}

/** The plan to crown "Best value": the cheapest per month, when there are at least two month plans to compare. */
function bestValueId(plans: SitePlan[]): string | null {
  const monthly = plans.filter((p) => perMonth(p) != null);
  if (monthly.length < 2) return null;
  return monthly.reduce((best, p) => (perMonth(p)! < perMonth(best)! ? p : best)).id;
}

function PlanCard({ plan, crowned }: { plan: SitePlan; crowned: boolean }) {
  const monthly = perMonth(plan);
  return (
    <article className="gs-plan" data-best={crowned || undefined}>
      {crowned && (
        <span className="gs-plan__crown">
          <PiCrownSimpleBold aria-hidden />
          Best value
        </span>
      )}
      <h3 className="gs-plan__name">{plan.name}</h3>
      <p className="gs-plan__price">
        <strong>{formatRupees(plan.pricePaise)}</strong>
        <span>/ {planLength(plan.durationMonths, plan.durationDays)}</span>
      </p>
      {monthly != null && plan.durationMonths! > 1 && <p className="gs-plan__note">That is {formatRupees(Math.round(monthly / 100) * 100)} a month</p>}
    </article>
  );
}

export function SitePlans({ page, index, joinHref }: { page: GymSitePage; index: number; joinHref: string | null }) {
  const { plans: section } = page.site;
  if (page.plans.length === 0) return null;
  const best = bestValueId(page.plans);
  return (
    <section className="gs-page gs-plans" id="plans" aria-labelledby="gs-plans-h" data-own-cta={joinHref ? true : undefined}>
      <div className="gs-wrap">
        <div className="gs-head gs-head--center">
          <SectionLabel index={index}>Membership</SectionLabel>
          <h2 id="gs-plans-h" className="gs-h2" data-reveal>
            {section.heading}
          </h2>
          {section.text && (
            <p className="gs-lead" data-reveal style={revealDelay(1)}>
              {section.text}
            </p>
          )}
        </div>
        <div data-reveal style={revealDelay(2)}>
          <Swiper label="Membership plans" gridOnWide>
            {page.plans.map((p) => (
              <PlanCard key={p.id} plan={p} crowned={p.id === best} />
            ))}
          </Swiper>
        </div>
        {/* One join button for all the plans: the plan itself is picked at the desk. */}
        {joinHref && (
          <div className="gs-plans__cta" data-reveal style={revealDelay(3)}>
            <a className="gs-btn gs-btn--accent gs-btn--lg" href={joinHref}>
              {page.site.hero.cta}
              <PiArrowUpRightBold aria-hidden />
            </a>
          </div>
        )}
      </div>
    </section>
  );
}
