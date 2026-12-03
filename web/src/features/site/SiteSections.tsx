/* The middle of a gym's website: about the gym with its highlights, what it offers, and its plans. Each is one full screen. */
import type { CSSProperties, ReactNode } from "react";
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
          <h2 id="gs-about-h" className="gs-h2" data-reveal>
            {about.heading}
          </h2>
          {about.text && (
            <p className="gs-lead" data-reveal style={revealDelay(1)}>
              {about.text}
            </p>
          )}
        </div>
      </div>
      {about.stats.length > 0 && (
        <dl className="gs-wrap gs-stats">
          {about.stats.map((s, i) => (
            <div key={`${s.label}-${i}`} className="gs-stat" data-reveal style={revealDelay(i)}>
              <FillText as="dd" className="gs-stat__value" text={s.value} />
              <dt className="gs-stat__label">
                <PiStarFourFill aria-hidden />
                {s.label}
              </dt>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

/** What the gym offers as big moving words over its photo: each line slides in from alternate sides and fills with colour. */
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
              <FillText className="gs-kin__word" text={item} />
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

function PlanCard({ plan, crowned, joinHref }: { plan: SitePlan; crowned: boolean; joinHref: string | null }) {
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
      {joinHref && (
        <a className={crowned ? "gs-btn gs-btn--accent gs-btn--block" : "gs-btn gs-btn--line gs-btn--block"} href={joinHref}>
          Choose plan
          <PiArrowUpRightBold aria-hidden />
        </a>
      )}
    </article>
  );
}

export function SitePlans({ page, index, joinHref }: { page: GymSitePage; index: number; joinHref: string | null }) {
  const { plans: section } = page.site;
  if (page.plans.length === 0) return null;
  const best = bestValueId(page.plans);
  return (
    <section className="gs-page gs-plans" id="plans" aria-labelledby="gs-plans-h">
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
              <PlanCard key={p.id} plan={p} crowned={p.id === best} joinHref={joinHref} />
            ))}
          </Swiper>
        </div>
      </div>
    </section>
  );
}
