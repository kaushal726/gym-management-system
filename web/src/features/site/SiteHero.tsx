/* The top of a gym's website: the photo full-bleed, the gym's name huge and condensed, word by word, and a moving band of
 * what the gym offers. No ordinary header bar. */
import { Fragment, type CSSProperties } from "react";
import { PiArrowUpRightBold, PiPhoneBold, PiStarFourFill } from "react-icons/pi";
import type { GymSitePage } from "../../../../shared/api.ts";
import { callLink } from "../../../../shared/phone.ts";
import { imageSource } from "./siteImage.ts";

const delay = (i: number) => ({ "--i": i }) as CSSProperties;

export function SiteHero({ page, joinHref }: { page: GymSitePage; joinHref: string | null }) {
  const { gym, site } = page;
  const photo = imageSource(site.hero.image, gym.id, "tall");
  const wide = imageSource(site.hero.image, gym.id, "wide");
  const words = site.hero.title.split(/\s+/).filter(Boolean);
  return (
    <header className="gs-hero" id="top" data-own-cta>
      <picture className="gs-hero__media">
        <source media="(min-width: 768px)" srcSet={wide.srcSet ?? wide.src} sizes="100vw" />
        <img src={photo.src} srcSet={photo.srcSet} sizes="100vw" alt="" fetchPriority="high" />
      </picture>
      <div className="gs-hero__scrim" aria-hidden />
      <svg className="gs-hero__slashes" viewBox="0 0 200 200" preserveAspectRatio="none" aria-hidden>
        <path d="M120 0 L200 0 L80 200 L0 200 Z" />
      </svg>

      <div className="gs-top">
        <a className="gs-top__brand" href="#top">
          {gym.name}
        </a>
        {gym.phone && (
          <a className="gs-top__call" href={callLink(gym.phone)} aria-label={`Call ${gym.name}`}>
            <PiPhoneBold aria-hidden />
          </a>
        )}
      </div>

      <div className="gs-hero__body">
        {gym.open && (
          <p className="gs-eyebrow gs-rise" style={delay(0)}>
            <span className="gs-pulse" aria-hidden />
            Now taking new members
          </p>
        )}
        <h1 className="gs-hero__title">
          {words.map((w, i) => (
            <Fragment key={`${w}-${i}`}>
              {i > 0 && " "}
              <span className="gs-word">
                <span className="gs-word__in" style={delay(i + 1)}>
                  {w}
                </span>
              </span>
            </Fragment>
          ))}
        </h1>
        {site.hero.subtitle && (
          <p className="gs-hero__sub gs-rise" style={delay(words.length + 1)}>
            {site.hero.subtitle}
          </p>
        )}
        <div className="gs-hero__ctas gs-rise" style={delay(words.length + 2)}>
          {joinHref && (
            <a className="gs-btn gs-btn--accent" href={joinHref}>
              {site.hero.cta}
              <PiArrowUpRightBold aria-hidden />
            </a>
          )}
          <a className="gs-btn gs-btn--glass" href={page.plans.length ? "#plans" : "#visit"}>
            {page.plans.length ? "See plans" : "Visit us"}
          </a>
        </div>
      </div>

      <SiteMarquee items={site.facilities.items} />
    </header>
  );
}

/** A tilted band of the gym's offerings that scrolls forever. The list is drawn twice so the loop has no seam. */
function SiteMarquee({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  const row = (hidden: boolean) => (
    <ul className="gs-marquee__row" aria-hidden={hidden || undefined}>
      {items.map((item, i) => (
        <li key={`${item}-${i}`}>
          <span>{item}</span>
          <PiStarFourFill aria-hidden />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="gs-marquee" role="presentation">
      <div className="gs-marquee__track">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
