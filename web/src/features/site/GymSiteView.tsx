/* A gym's whole website, drawn from its saved words and pictures. The same view is the public page and the owner's preview. */
import { useEffect, useRef, useState } from "react";
import { PiArrowUpRightBold, PiPhoneBold } from "react-icons/pi";
import type { GymSitePage } from "../../../../shared/api.ts";
import { callLink } from "../../../../shared/phone.ts";
import { useGymBrand } from "../../lib/brand.ts";
import { SiteHero } from "./SiteHero.tsx";
import { SiteAbout, SiteFacilities, SitePlans } from "./SiteSections.tsx";
import { SiteFinale, SiteFooter, SiteGallery, SiteTrainers, SiteVisit } from "./SiteSectionsMore.tsx";
import { observeAnyVisible, useReveal } from "./useReveal.ts";

const SNAP_CLASS = "gs-snap";

/** The sections in page order, with whether each one has something to show; only shown ones get a number. */
function numbered(page: GymSitePage): Record<"about" | "facilities" | "plans" | "trainers" | "gallery" | "visit", number> {
  const { site, gym } = page;
  const order = [
    ["about", true],
    ["facilities", site.facilities.items.length > 0],
    ["plans", page.plans.length > 0],
    ["trainers", site.trainers.people.length > 0],
    ["gallery", site.gallery.images.length > 0],
    ["visit", site.visit.hours.length > 0 || !!gym.address || !!site.visit.mapUrl || !!gym.phone],
  ] as const;
  let n = 0;
  return Object.fromEntries(order.map(([key, shown]) => [key, shown ? ++n : 0])) as ReturnType<typeof numbered>;
}

export function GymSiteView({ page }: { page: GymSitePage }) {
  useGymBrand(page.gym.id);
  const root = useRef<HTMLDivElement>(null);
  // The sticky bar shows only where no section's own join or call button is on screen, so a button never shows twice.
  const [ownCtaShown, setOwnCtaShown] = useState(true);
  useReveal(root, [page]);
  useEffect(() => {
    const sections = Array.from(root.current?.querySelectorAll("[data-own-cta]") ?? []);
    return observeAnyVisible(sections, setOwnCtaShown);
  }, [page]);
  // Page-by-page scrolling: each section stops at the top of the screen. Only while the site is open.
  useEffect(() => {
    document.documentElement.classList.add(SNAP_CLASS);
    return () => document.documentElement.classList.remove(SNAP_CLASS);
  }, []);

  const joinHref = page.gym.open ? `/g/${page.gym.slug}` : null;
  const no = numbered(page);
  return (
    <div className="gs" ref={root}>
      <SiteHero page={page} joinHref={joinHref} />
      <main>
        <SiteAbout page={page} index={no.about} />
        <SiteFacilities page={page} index={no.facilities} />
        <SitePlans page={page} index={no.plans} joinHref={joinHref} />
        <SiteTrainers page={page} index={no.trainers} />
        <SiteGallery page={page} index={no.gallery} />
        <SiteVisit page={page} index={no.visit} />
        <SiteFinale page={page} joinHref={joinHref} />
      </main>
      <SiteFooter page={page} />
      {(joinHref || page.gym.phone) && (
        <div className="gs-dock" data-shown={!ownCtaShown || undefined} aria-hidden={ownCtaShown || undefined}>
          {page.gym.phone && (
            <a className="gs-dock__call" href={callLink(page.gym.phone)} aria-label={`Call ${page.gym.name}`} tabIndex={ownCtaShown ? -1 : 0}>
              <PiPhoneBold aria-hidden />
            </a>
          )}
          {joinHref && (
            <a className="gs-btn gs-btn--accent gs-dock__join" href={joinHref} tabIndex={ownCtaShown ? -1 : 0}>
              {page.site.hero.cta}
              <PiArrowUpRightBold aria-hidden />
            </a>
          )}
        </div>
      )}
    </div>
  );
}
