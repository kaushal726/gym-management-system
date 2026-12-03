/* The middle of a gym's website: about the gym with its numbers, what it offers, and its plans. */
import type { CSSProperties, ReactNode } from "react";
import { PiArrowUpRightBold, PiCrownSimpleBold } from "react-icons/pi";
import type { GymSitePage, SitePlan } from "../../../../shared/api.ts";
import { formatRupees } from "../../../../shared/money.ts";
import { planLength } from "../../lib/format.ts";
import { facilityIcon } from "./facilityIcon.tsx";
import { imageSource } from "./siteImage.ts";

export const revealDelay = (i: number) => ({ "--i": i }) as CSSProperties;

/** The small numbered label over every section heading: "01 — About". */
export function SectionLabel({ index, children }: { index: number; children: ReactNode }) {
  return (
    <p className="gs-label" data-reveal>
      <span className="gs-label__no">{String(index).padStart(2, "0")}</span>
      <span className="gs-label__line" aria-hidden />
      {children}
    </p>
  );
}

export function SiteAbout({ page, index }: { page: GymSitePage; index: number }) {
  const { about } = page.site;
  const photo = imageSource(about.image, page.gym.id, "tall");
  return (
    <section className="gs-section gs-about" id="about" aria-labelledby="gs-about-h">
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
          {about.stats.length > 0 && (
            <dl className="gs-stats">
              {about.stats.map((s, i) => (
                <div key={`${s.label}-${i}`} className="gs-stat" data-reveal style={revealDelay(i + 2)}>
                  <dt>{s.label}</dt>
                  <dd>{s.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </section>
  );
}

export function SiteFacilities({ page, index }: { page: GymSitePage; index: number }) {
  const { facilities } = page.site;
  if (facilities.items.length === 0) return null;
  const photo = imageSource(facilities.image, page.gym.id, "wide");
  return (
    <section className="gs-section gs-facilities" aria-labelledby="gs-fac-h">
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
        <div className="gs-facilities__grid">
          <figure className="gs-facilities__photo" data-reveal>
            <img src={photo.src} srcSet={photo.srcSet} sizes="(min-width: 900px) 45vw, 92vw" alt="" loading="lazy" />
            <figcaption>
              <strong>{facilities.items.length}</strong>
              <span>things to train with</span>
            </figcaption>
          </figure>
          <ul className="gs-tiles">
            {facilities.items.map((item, i) => (
              <li key={item} className="gs-tile" data-reveal style={revealDelay(i % 6)}>
                <span className="gs-tile__icon" aria-hidden>
                  {facilityIcon(item)}
                </span>
                <span className="gs-tile__name">{item}</span>
              </li>
            ))}
          </ul>
        </div>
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

export function SitePlans({ page, index, joinHref }: { page: GymSitePage; index: number; joinHref: string | null }) {
  const { plans: section } = page.site;
  if (page.plans.length === 0) return null;
  const best = bestValueId(page.plans);
  return (
    <section className="gs-section gs-plans" id="plans" aria-labelledby="gs-plans-h">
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
        <ul className="gs-plan-list">
          {page.plans.map((p, i) => {
            const monthly = perMonth(p);
            const crowned = p.id === best;
            return (
              <li key={p.id} className="gs-plan" data-best={crowned || undefined} data-reveal style={revealDelay(i % 4)}>
                {crowned && (
                  <span className="gs-plan__crown">
                    <PiCrownSimpleBold aria-hidden />
                    Best value
                  </span>
                )}
                <h3 className="gs-plan__name">{p.name}</h3>
                <p className="gs-plan__price">
                  <strong>{formatRupees(p.pricePaise)}</strong>
                  <span>/ {planLength(p.durationMonths, p.durationDays)}</span>
                </p>
                {monthly != null && p.durationMonths! > 1 && <p className="gs-plan__note">That is {formatRupees(Math.round(monthly / 100) * 100)} a month</p>}
                {joinHref && (
                  <a className={crowned ? "gs-btn gs-btn--accent gs-btn--block" : "gs-btn gs-btn--line gs-btn--block"} href={joinHref}>
                    Choose plan
                    <PiArrowUpRightBold aria-hidden />
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
