/* The end of a gym's website: the coaches, the gallery, timings and the way there, and a last big call to join. */
import type { CSSProperties } from "react";
import { PiArrowUpRightBold, PiClockBold, PiMapPinBold, PiPhoneBold, PiWhatsappLogoBold } from "react-icons/pi";
import type { GymSitePage } from "../../../../shared/api.ts";
import { callLink, whatsappLink } from "../../../../shared/phone.ts";
import { PLANS_PAGE_PATH } from "../../lib/publicLinks.ts";
import { initials } from "../../lib/format.ts";
import { SectionLabel, revealDelay } from "./SiteSections.tsx";
import { Swiper } from "./Swiper.tsx";
import { imageSource } from "./siteImage.ts";

export function SiteTrainers({ page, index }: { page: GymSitePage; index: number }) {
  const { trainers } = page.site;
  if (trainers.people.length === 0) return null;
  return (
    <section className="gs-page gs-trainers" aria-labelledby="gs-tr-h">
      <div className="gs-wrap">
        <div className="gs-head">
          <SectionLabel index={index}>Coaches</SectionLabel>
          <h2 id="gs-tr-h" className="gs-h2" data-reveal>
            {trainers.heading}
          </h2>
          {trainers.text && (
            <p className="gs-lead" data-reveal style={revealDelay(1)}>
              {trainers.text}
            </p>
          )}
        </div>
        <Swiper label="Coaches" gridOnWide className="gs-people">
          {trainers.people.map((p, i) => {
            const photo = p.image ? imageSource(p.image, page.gym.id, "tall") : null;
            return (
              <div key={`${p.name}-${i}`} className="gs-person">
                <div className="gs-person__photo">
                  {photo ? (
                    <img src={photo.src} srcSet={photo.srcSet} sizes="(min-width: 900px) 22vw, 70vw" alt={p.name} loading="lazy" />
                  ) : (
                    <svg viewBox="0 0 100 125" aria-hidden className="gs-person__mono">
                      <rect width="100" height="125" />
                      <text x="50" y="62" textAnchor="middle" dominantBaseline="central">
                        {initials(p.name)}
                      </text>
                    </svg>
                  )}
                </div>
                <div className="gs-person__text">
                  <h3>{p.name}</h3>
                  {p.role && <p>{p.role}</p>}
                </div>
              </div>
            );
          })}
        </Swiper>
      </div>
    </section>
  );
}

export function SiteGallery({ page, index }: { page: GymSitePage; index: number }) {
  const { gallery } = page.site;
  if (gallery.images.length === 0) return null;
  return (
    <section className="gs-page gs-gallery" aria-labelledby="gs-gal-h">
      <div className="gs-wrap">
        <div className="gs-head">
          <SectionLabel index={index}>Gallery</SectionLabel>
          <h2 id="gs-gal-h" className="gs-h2" data-reveal>
            {gallery.heading}
          </h2>
        </div>
      </div>
      <div data-reveal style={revealDelay(1)}>
        <Swiper label="Photos of the gym" focus className="gs-shots">
          {gallery.images.map((img, i) => {
            const photo = imageSource(img, page.gym.id, "wide");
            return (
              <figure key={`${img}-${i}`} className="gs-shot">
                <img src={photo.src} srcSet={photo.srcSet} sizes="(min-width: 900px) 70vw, 86vw" alt="" loading="lazy" />
              </figure>
            );
          })}
        </Swiper>
      </div>
    </section>
  );
}

/** A map pin with rings that pulse outward, in SVG. */
function PulsePin() {
  return (
    <svg className="gs-pin" viewBox="0 0 120 120" aria-hidden>
      <circle cx="60" cy="60" r="20" className="gs-pin__ring" />
      <circle cx="60" cy="60" r="20" className="gs-pin__ring gs-pin__ring--late" />
      <circle cx="60" cy="60" r="16" className="gs-pin__dot" />
    </svg>
  );
}

export function SiteVisit({ page, index }: { page: GymSitePage; index: number }) {
  const { visit } = page.site;
  const { gym } = page;
  const hasPlace = gym.address || visit.mapUrl;
  if (visit.hours.length === 0 && !hasPlace && !gym.phone) return null;
  return (
    <section className="gs-page gs-visit" id="visit" aria-labelledby="gs-visit-h" data-own-cta={gym.phone ? true : undefined}>
      <div className="gs-wrap">
        <div className="gs-head">
          <SectionLabel index={index}>Visit</SectionLabel>
          <h2 id="gs-visit-h" className="gs-h2" data-reveal>
            {visit.heading}
          </h2>
        </div>
        <Swiper label="Timings and location" gridOnWide className="gs-visit__cards">
          {visit.hours.length > 0 && (
            <div className="gs-card gs-hours">
              <h3 className="gs-card__title">
                <PiClockBold aria-hidden />
                Timings
              </h3>
              <dl>
                {visit.hours.map((h, i) => (
                  <div key={`${h.days}-${i}`} className="gs-hours__row">
                    <dt>{h.days}</dt>
                    <dd>{h.time}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          <div className="gs-card gs-place">
            <PulsePin />
            <h3 className="gs-card__title">
              <PiMapPinBold aria-hidden />
              {gym.name}
            </h3>
            {gym.address && <p className="gs-place__address">{gym.address}</p>}
            <div className="gs-place__actions">
              {visit.mapUrl && (
                <a className="gs-btn gs-btn--accent" href={visit.mapUrl} target="_blank" rel="noopener noreferrer">
                  Directions
                  <PiArrowUpRightBold aria-hidden />
                </a>
              )}
              {gym.phone && (
                <a className="gs-btn gs-btn--line" href={callLink(gym.phone)}>
                  <PiPhoneBold aria-hidden />
                  Call
                </a>
              )}
              {gym.phone && (
                <a className="gs-btn gs-btn--line" href={whatsappLink(gym.phone, `Hi ${gym.name}, I would like to know more about joining.`)} target="_blank" rel="noopener noreferrer">
                  <PiWhatsappLogoBold aria-hidden />
                  WhatsApp
                </a>
              )}
            </div>
          </div>
        </Swiper>
      </div>
    </section>
  );
}

export function SiteFinale({ page, joinHref }: { page: GymSitePage; joinHref: string | null }) {
  const { cta } = page.site;
  const photo = imageSource(cta.image, page.gym.id, "wide");
  return (
    <section className="gs-page gs-finale" aria-labelledby="gs-finale-h" data-own-cta={joinHref ? true : undefined}>
      <img className="gs-finale__bg" src={photo.src} srcSet={photo.srcSet} sizes="100vw" alt="" loading="lazy" />
      <div className="gs-finale__scrim" aria-hidden />
      <div className="gs-wrap gs-finale__body">
        <h2 id="gs-finale-h" className="gs-finale__title" data-reveal>
          {cta.heading}
        </h2>
        {cta.text && (
          <p className="gs-lead" data-reveal style={revealDelay(1)}>
            {cta.text}
          </p>
        )}
        {joinHref && (
          <a className="gs-btn gs-btn--accent gs-btn--lg" href={joinHref} data-reveal style={revealDelay(2)}>
            {page.site.hero.cta}
            <PiArrowUpRightBold aria-hidden />
          </a>
        )}
      </div>
    </section>
  );
}

export function SiteFooter({ page }: { page: GymSitePage }) {
  return (
    <footer className="gs-footer">
      <div className="gs-wrap gs-footer__row">
        <span className="gs-footer__name">{page.gym.name}</span>
        <a className="gs-footer__by" href={PLANS_PAGE_PATH}>
          Website by <strong>GymDesk</strong>
        </a>
      </div>
      <p className="gs-footer__giant" aria-hidden style={{ "--len": Math.max(page.gym.name.length, 6) } as CSSProperties}>
        {page.gym.name}
      </p>
    </footer>
  );
}
