/* The top of a gym's website: the photo full-bleed, the gym's name huge and condensed, word by word, a spinning
 * "join today" seal, and a moving band of what the gym offers. No ordinary header bar. */
import { Fragment, type CSSProperties } from "react";
import { PiArrowDownBold, PiArrowUpRightBold, PiPhoneBold, PiStarFourFill } from "react-icons/pi";
import type { GymSitePage } from "../../../../shared/api.ts";
import { callLink } from "../../../../shared/phone.ts";
import { initials } from "../../lib/format.ts";
import { imageSource } from "./siteImage.ts";

const delay = (i: number) => ({ "--i": i }) as CSSProperties;

/** A monogram in a ring, drawn in SVG so it is sharp at any size. */
function Monogram({ name }: { name: string }) {
  return (
    <svg className="gs-mono" viewBox="0 0 48 48" aria-hidden>
      <circle cx="24" cy="24" r="22.5" className="gs-mono__ring" />
      <circle cx="24" cy="24" r="18" className="gs-mono__fill" />
      <text x="24" y="24" className="gs-mono__text" textAnchor="middle" dominantBaseline="central">
        {initials(name)}
      </text>
    </svg>
  );
}

/** A round seal whose words run around the edge and slowly turn: "JOIN TODAY • <GYM> •". */
function JoinSeal({ name, href }: { name: string; href: string }) {
  const words = `JOIN TODAY • ${name.toUpperCase().slice(0, 22)} • `;
  return (
    <a className="gs-seal" href={href} aria-label={`Join ${name}`}>
      <svg className="gs-seal__ring" viewBox="0 0 120 120" aria-hidden>
        <defs>
          <path id="gs-seal-path" d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0" />
        </defs>
        <circle cx="60" cy="60" r="58" className="gs-seal__disc" />
        <text className="gs-seal__words">
          <textPath href="#gs-seal-path" textLength="289">
            {words}
          </textPath>
        </text>
      </svg>
      <PiArrowUpRightBold className="gs-seal__arrow" aria-hidden />
    </a>
  );
}

export function SiteHero({ page, joinHref }: { page: GymSitePage; joinHref: string | null }) {
  const { gym, site } = page;
  const photo = imageSource(site.hero.image, gym.id, "tall");
  const wide = imageSource(site.hero.image, gym.id, "wide");
  const words = site.hero.title.split(/\s+/).filter(Boolean);
  return (
    <header className="gs-hero" id="top">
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
          <Monogram name={gym.name} />
          <span>{gym.name}</span>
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

      {joinHref && <JoinSeal name={gym.name} href={joinHref} />}
      <a className="gs-hero__scroll" href="#about" aria-label="Scroll down">
        <PiArrowDownBold aria-hidden />
      </a>
    </header>
  );
}

/** A tilted band of the gym's offerings that scrolls forever. The list is drawn twice so the loop has no seam. */
export function SiteMarquee({ items }: { items: string[] }) {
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
