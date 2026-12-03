/* The fields for each section of the gym's website. Each editor gets its section and a setter; the page owns saving. */
import { useState, type ReactNode } from "react";
import { PiPlusBold, PiXBold } from "react-icons/pi";
import { SITE_LIMITS, cleanMapUrl, type GymSite, type SiteHours, type SitePerson, type SiteStat } from "../../../../../shared/site.ts";
import { Button, IconButton } from "../../../components/ui/Button.tsx";
import { Switch, TextAreaField, TextField } from "../../../components/ui/Field.tsx";
import { GalleryField, PhotoField, SmallPhotoField, type PhotoLibrary } from "./PhotoPicker.tsx";

type Setter<K extends keyof GymSite> = (next: GymSite[K]) => void;

/** Ideas the owner can tap to add, so the list is quick to fill on a phone. */
const FACILITY_IDEAS = ["AC gym", "Cardio zone", "Free weights", "Strength machines", "Personal training", "Changing rooms", "Lockers", "Showers", "Drinking water", "Parking", "CrossFit", "Yoga", "Zumba", "Diet plans", "Steam bath", "Wi-Fi"];

/** A short text field that shows how many characters are left. */
function Text({ label, value, max, onChange, hint, area }: { label: string; value: string; max: number; onChange: (v: string) => void; hint?: string; area?: boolean }) {
  const props = { label, value, maxLength: max, hint: hint ?? `${value.length} / ${max}`, onChange: (e: { target: { value: string } }) => onChange(e.target.value) };
  return area ? <TextAreaField {...props} rows={5} /> : <TextField {...props} />;
}

/** A list the owner can add rows to and remove rows from, up to a limit. */
function Rows<T>({ items, max, empty, render, onChange, addLabel }: { items: T[]; max: number; empty: T; render: (item: T, set: (next: T) => void) => ReactNode; onChange: (next: T[]) => void; addLabel: string }) {
  return (
    <div className="ws-rows">
      {items.map((item, i) => (
        <div key={i} className="ws-row">
          <div className="ws-row__fields">{render(item, (next) => onChange(items.map((it, j) => (j === i ? next : it))))}</div>
          <IconButton label="Remove" icon={<PiXBold />} onClick={() => onChange(items.filter((_, j) => j !== i))} />
        </div>
      ))}
      {items.length < max && (
        <Button size="sm" icon={<PiPlusBold />} onClick={() => onChange([...items, empty])}>
          {addLabel}
        </Button>
      )}
    </div>
  );
}

export function HeroEditor({ value, set, library }: { value: GymSite["hero"]; set: Setter<"hero">; library: PhotoLibrary }) {
  return (
    <>
      <Text label="Big title" value={value.title} max={SITE_LIMITS.title} onChange={(title) => set({ ...value, title })} hint="Usually your gym's name. Each word gets its own line on a phone." />
      <Text label="Line under it" value={value.subtitle} max={SITE_LIMITS.subtitle} onChange={(subtitle) => set({ ...value, subtitle })} area />
      <Text label="Join button text" value={value.cta} max={SITE_LIMITS.cta} onChange={(cta) => set({ ...value, cta })} />
      <PhotoField label="Cover photo" value={value.image} onChange={(image) => set({ ...value, image })} library={library} />
    </>
  );
}

export function AboutEditor({ value, set, library }: { value: GymSite["about"]; set: Setter<"about">; library: PhotoLibrary }) {
  return (
    <>
      <Text label="Heading" value={value.heading} max={SITE_LIMITS.heading} onChange={(heading) => set({ ...value, heading })} />
      <Text label="About your gym" value={value.text} max={SITE_LIMITS.text} onChange={(text) => set({ ...value, text })} area />
      <div className="field">
        <span className="field__label">Highlights</span>
        <Rows<SiteStat>
          items={value.stats}
          max={SITE_LIMITS.stats}
          empty={{ value: "", label: "" }}
          addLabel="Add highlight"
          onChange={(stats) => set({ ...value, stats })}
          render={(s, setS) => (
            <>
              <TextField label="Big text" placeholder="500+" value={s.value} maxLength={SITE_LIMITS.statValue} onChange={(e) => setS({ ...s, value: e.target.value })} />
              <TextField label="Small text" placeholder="Happy members" value={s.label} maxLength={SITE_LIMITS.statLabel} onChange={(e) => setS({ ...s, label: e.target.value })} />
            </>
          )}
        />
      </div>
      <PhotoField label="Photo" value={value.image} onChange={(image) => set({ ...value, image })} library={library} />
    </>
  );
}

export function FacilitiesEditor({ value, set, library }: { value: GymSite["facilities"]; set: Setter<"facilities">; library: PhotoLibrary }) {
  const [draft, setDraft] = useState("");
  const full = value.items.length >= SITE_LIMITS.facilities;
  const add = (item: string) => {
    const clean = item.trim().slice(0, SITE_LIMITS.facility);
    if (!clean || full || value.items.some((i) => i.toLowerCase() === clean.toLowerCase())) return;
    set({ ...value, items: [...value.items, clean] });
  };
  const ideas = FACILITY_IDEAS.filter((idea) => !value.items.some((i) => i.toLowerCase() === idea.toLowerCase()));
  return (
    <>
      <Text label="Heading" value={value.heading} max={SITE_LIMITS.heading} onChange={(heading) => set({ ...value, heading })} />
      <Text label="Line under it" value={value.text} max={SITE_LIMITS.text} onChange={(text) => set({ ...value, text })} />
      <div className="field">
        <span className="field__label">
          What you offer ({value.items.length} / {SITE_LIMITS.facilities})
        </span>
        <div className="ws-chips">
          {value.items.map((item) => (
            <button key={item} type="button" className="chip ws-chip" onClick={() => set({ ...value, items: value.items.filter((i) => i !== item) })} aria-label={`Remove ${item}`}>
              {item}
              <PiXBold aria-hidden />
            </button>
          ))}
        </div>
        {!full && (
          <form
            className="ws-add"
            onSubmit={(e) => {
              e.preventDefault();
              add(draft);
              setDraft("");
            }}
          >
            <input className="input" placeholder="Type one, like Steam bath" value={draft} maxLength={SITE_LIMITS.facility} onChange={(e) => setDraft(e.target.value)} aria-label="New facility" />
            <Button type="submit" icon={<PiPlusBold />} disabled={!draft.trim()}>
              Add
            </Button>
          </form>
        )}
        {!full && ideas.length > 0 && (
          <div className="ws-ideas">
            <span className="muted">Quick add:</span>
            {ideas.slice(0, 8).map((idea) => (
              <button key={idea} type="button" className="chip" onClick={() => add(idea)}>
                <PiPlusBold aria-hidden />
                {idea}
              </button>
            ))}
          </div>
        )}
      </div>
      <PhotoField label="Photo" value={value.image} onChange={(image) => set({ ...value, image })} library={library} />
    </>
  );
}

export function PlansEditor({ value, set }: { value: GymSite["plans"]; set: Setter<"plans"> }) {
  return (
    <>
      <Switch checked={value.show} onChange={(show) => set({ ...value, show })} label="Show my plans and prices" hint="Your active plans from the Plans page, cheapest first." />
      <Text label="Heading" value={value.heading} max={SITE_LIMITS.heading} onChange={(heading) => set({ ...value, heading })} />
      <Text label="Line under it" value={value.text} max={SITE_LIMITS.text} onChange={(text) => set({ ...value, text })} />
    </>
  );
}

export function TrainersEditor({ value, set, library }: { value: GymSite["trainers"]; set: Setter<"trainers">; library: PhotoLibrary }) {
  return (
    <>
      <Text label="Heading" value={value.heading} max={SITE_LIMITS.heading} onChange={(heading) => set({ ...value, heading })} />
      <Text label="Line under it" value={value.text} max={SITE_LIMITS.text} onChange={(text) => set({ ...value, text })} />
      <div className="field">
        <span className="field__label">Coaches (the section is hidden until you add one)</span>
        <Rows<SitePerson>
          items={value.people}
          max={SITE_LIMITS.trainers}
          empty={{ name: "", role: "", image: null }}
          addLabel="Add coach"
          onChange={(people) => set({ ...value, people })}
          render={(p, setP) => (
            <div className="ws-person">
              <SmallPhotoField value={p.image} onChange={(image) => setP({ ...p, image })} library={library} label="Coach photo" />
              <div className="ws-person__fields">
                <TextField label="Name" value={p.name} maxLength={SITE_LIMITS.personName} onChange={(e) => setP({ ...p, name: e.target.value })} />
                <TextField label="Speciality" placeholder="Strength coach" value={p.role} maxLength={SITE_LIMITS.personRole} onChange={(e) => setP({ ...p, role: e.target.value })} />
              </div>
            </div>
          )}
        />
      </div>
    </>
  );
}

export function GalleryEditor({ value, set, library }: { value: GymSite["gallery"]; set: Setter<"gallery">; library: PhotoLibrary }) {
  return (
    <>
      <Text label="Heading" value={value.heading} max={SITE_LIMITS.heading} onChange={(heading) => set({ ...value, heading })} />
      <GalleryField value={value.images} onChange={(images) => set({ ...value, images })} library={library} />
    </>
  );
}

export function VisitEditor({ value, set }: { value: GymSite["visit"]; set: Setter<"visit"> }) {
  return (
    <>
      <Text label="Heading" value={value.heading} max={SITE_LIMITS.heading} onChange={(heading) => set({ ...value, heading })} />
      <div className="field">
        <span className="field__label">Timings</span>
        <Rows<SiteHours>
          items={value.hours}
          max={SITE_LIMITS.hours}
          empty={{ days: "", time: "" }}
          addLabel="Add timing"
          onChange={(hours) => set({ ...value, hours })}
          render={(h, setH) => (
            <>
              <TextField label="Days" placeholder="Monday to Saturday" value={h.days} maxLength={SITE_LIMITS.hoursDays} onChange={(e) => setH({ ...h, days: e.target.value })} />
              <TextField label="Time" placeholder="5:30 AM - 10:00 PM" value={h.time} maxLength={SITE_LIMITS.hoursTime} onChange={(e) => setH({ ...h, time: e.target.value })} />
            </>
          )}
        />
      </div>
      <TextField
        label="Google Maps link"
        optional
        value={value.mapUrl}
        maxLength={SITE_LIMITS.mapUrl}
        onChange={(e) => set({ ...value, mapUrl: e.target.value })}
        error={value.mapUrl.trim() && !cleanMapUrl(value.mapUrl) ? "Please paste a Google Maps link." : null}
        hint="In Google Maps, open your gym, tap Share and paste the link here. The address and phone come from Settings."
      />
    </>
  );
}

export function FinaleEditor({ value, set, library }: { value: GymSite["cta"]; set: Setter<"cta">; library: PhotoLibrary }) {
  return (
    <>
      <Text label="Heading" value={value.heading} max={SITE_LIMITS.heading} onChange={(heading) => set({ ...value, heading })} />
      <Text label="Line under it" value={value.text} max={SITE_LIMITS.text} onChange={(text) => set({ ...value, text })} />
      <PhotoField label="Background photo" value={value.image} onChange={(image) => set({ ...value, image })} library={library} />
    </>
  );
}
