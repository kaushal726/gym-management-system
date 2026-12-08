/* /admin/:gymId/website (owner, Pro and Max): the switch that puts the gym's public website online at /gym/<slug>. Max can also change the
 * words and pictures of each section; Pro publishes the ready-made site as it is. The layout is fixed either way. */
import { useEffect, useMemo, useState } from "react";
import { PiArrowSquareOutBold, PiCopyBold, PiEyeBold, PiGlobeHemisphereEastBold, PiRocketLaunchBold } from "react-icons/pi";
import type { GymSiteEditor, SitePhoto } from "../../../../../shared/api.ts";
import { cleanMapUrl, normalizeSite, photosInUse, type GymSite } from "../../../../../shared/site.ts";
import { api, errorMessage } from "../../../lib/api.ts";
import { useApi } from "../../../lib/useApi.ts";
import { Button } from "../../../components/ui/Button.tsx";
import { CollapseCard } from "../../../components/ui/CollapseCard.tsx";
import { Badge, ErrorState, ListSkeleton } from "../../../components/ui/Feedback.tsx";
import { useToast } from "../../../components/ui/Toast.tsx";
import { UpgradeNote } from "../FeatureGate.tsx";
import { useAdmin } from "../AdminShell.tsx";
import { QrPosterCard } from "../QrPosterCard.tsx";
import type { PhotoLibrary } from "./PhotoPicker.tsx";
import { AboutEditor, FacilitiesEditor, FinaleEditor, GalleryEditor, HeroEditor, PlansEditor, TrainersEditor, VisitEditor } from "./SectionEditors.tsx";

/** The steps under the website's QR, instead of the join steps. */
const WEBSITE_QR_STEPS = ["Scan the code", "See plans and photos", "Join in a minute"] as const;

function siteUrl(slug: string): string {
  return `${window.location.origin}/gym/${slug}`;
}

/** The card at the top: is the site live, where it lives, and the button that publishes it. */
function PublishCard({ slug, gymId, live, busy, dirty, canEdit, onPublish, onUnpublish }: { slug: string; gymId: string; live: boolean; busy: boolean; dirty: boolean; canEdit: boolean; onPublish: () => void; onUnpublish: () => void }) {
  const toast = useToast();
  const url = siteUrl(slug);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast("Link copied");
    } catch {
      toast("Couldn't copy. Please copy the link by hand.", "error");
    }
  };
  return (
    <section className="card ws-publish" data-live={live || undefined}>
      <div className="ws-publish__art" aria-hidden>
        <PiGlobeHemisphereEastBold />
      </div>
      <div className="ws-publish__text">
        <div className="ws-publish__status">
          <Badge tone={live ? "success" : "neutral"}>{live ? "Live" : "Draft"}</Badge>
          {live && dirty && <span className="muted">Unsaved changes are not live yet</span>}
        </div>
        <h2>{live ? "Your website is live" : "Publish your gym's website"}</h2>
        <p className="muted">{live ? "Share this link on WhatsApp, Instagram and Google Maps." : (canEdit ? "Fill in each section below, look at the preview, then publish to get your link and QR." : "Look at the preview, then publish to get your link and QR.")}</p>
        <div className="ws-url">
          <code>{url.replace(/^https?:\/\//, "")}</code>
          {live && (
            <>
              <Button size="sm" variant="ghost" icon={<PiCopyBold />} onClick={copy}>
                Copy
              </Button>
              <a className="btn btn--ghost btn--sm" href={url} target="_blank" rel="noopener noreferrer">
                <PiArrowSquareOutBold aria-hidden />
                Open
              </a>
            </>
          )}
        </div>
      </div>
      <div className="ws-publish__actions">
        <a className="btn btn--secondary" href={`/site-preview/${gymId}`} target="_blank" rel="noopener noreferrer">
          <PiEyeBold aria-hidden />
          Preview
        </a>
        {live ? (
          <Button variant="danger-ghost" loading={busy} onClick={onUnpublish}>
            Take offline
          </Button>
        ) : (
          <Button variant="primary" icon={<PiRocketLaunchBold />} loading={busy} onClick={onPublish}>
            {dirty ? "Save and publish" : "Publish"}
          </Button>
        )}
      </div>
    </section>
  );
}

export function WebsitePage() {
  const { gymId, gym } = useAdmin();
  const toast = useToast();
  const editor = useApi<GymSiteEditor>(`/gyms/${gymId}/site`);
  const [site, setSite] = useState<GymSite | null>(null);
  const [saved, setSaved] = useState<string>("");
  const [photos, setPhotos] = useState<SitePhoto[]>([]);
  const [publishedAt, setPublishedAt] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    if (!editor.data) return;
    setSite(editor.data.site);
    setSaved(JSON.stringify(editor.data.site));
    setPhotos(editor.data.photos);
    setPublishedAt(editor.data.publishedAt);
  }, [editor.data]);

  const dirty = site != null && JSON.stringify(site) !== saved;
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const library: PhotoLibrary = useMemo(
    () => ({
      gymId,
      photos,
      inUse: site ? photosInUse(site) : new Set<string>(),
      onUploaded: (photo) => setPhotos((list) => [...list, photo]),
      onRemove: async (photoId) => {
        await api.post(`/gyms/${gymId}/site/photos/${photoId}/remove`);
        const remaining = photos.filter((p) => p.id !== photoId);
        setPhotos(remaining);
        // Sections showing the photo go back to their default picture, here and in what is saved.
        const ids = new Set(remaining.map((p) => p.id));
        setSite((s) => (s ? normalizeSite(s, gym.name, ids) : s));
        setSaved((json) => (json ? JSON.stringify(normalizeSite(JSON.parse(json), gym.name, ids)) : json));
      },
    }),
    [gymId, photos, site, gym.name],
  );

  if (editor.error && !editor.data) {
    return (
      <div className="page">
        <div className="card">
          <ErrorState message={editor.error.message} onRetry={editor.reload} />
        </div>
      </div>
    );
  }
  if (!site) {
    return (
      <div className="page">
        <div className="card card--pad">
          <ListSkeleton rows={4} />
        </div>
      </div>
    );
  }

  const set = <K extends keyof GymSite>(key: K) => (next: GymSite[K]) => setSite((s) => (s ? { ...s, [key]: next } : s));
  const badMap = site.visit.mapUrl.trim() !== "" && !cleanMapUrl(site.visit.mapUrl);

  const save = async (): Promise<boolean> => {
    if (badMap) {
      toast("Please fix the Google Maps link first.", "error");
      return false;
    }
    setSaving(true);
    try {
      const res = await api.patch<{ site: GymSite }>(`/gyms/${gymId}/site`, { site });
      setSite(res.site);
      setSaved(JSON.stringify(res.site));
      toast("Website saved");
      return true;
    } catch (err) {
      toast(errorMessage(err), "error");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const setLive = async (published: boolean) => {
    if (published && dirty && !(await save())) return;
    setPublishing(true);
    try {
      const res = await api.post<{ publishedAt: string | null }>(`/gyms/${gymId}/site/publish`, { published });
      setPublishedAt(res.publishedAt);
      toast(published ? "Your website is live" : "Your website is offline");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setPublishing(false);
    }
  };

  const canEdit = gym.plan.features.websiteEdit;
  const trainersCount = site.trainers.people.length;
  return (
    <div className="page ws">
      <div className="page-head">
        <div>
          <h1>Website</h1>
          <p>{canEdit ? "Your gym's own page. Change the words and photos; the design stays the same." : "Your gym's own page, ready with our words and pictures."}</p>
        </div>
      </div>
      <PublishCard slug={gym.slug} gymId={gymId} live={publishedAt != null} busy={publishing} dirty={dirty} canEdit={canEdit} onPublish={() => setLive(true)} onUnpublish={() => setLive(false)} />
      {publishedAt != null && (
        <CollapseCard title="Website QR" summary="Print it or share it, so people can open your website" bodyClassName="ws-qr">
          <QrPosterCard
            poster={{ gymId, gymName: gym.name, joinUrl: siteUrl(gym.slug), lead: "Scan to see our gym", steps: WEBSITE_QR_STEPS }}
            fileName={`${gym.slug}-website-qr.png`}
          />
        </CollapseCard>
      )}

      {canEdit ? (
        <>
        <div className="ws-sections">
          <CollapseCard title="1. Top of the page" summary={site.hero.title} openOnWide bodyClassName="form-grid">
            <HeroEditor value={site.hero} set={set("hero")} library={library} />
          </CollapseCard>
          <CollapseCard title="2. About" summary={site.about.heading} bodyClassName="form-grid">
            <AboutEditor value={site.about} set={set("about")} library={library} />
          </CollapseCard>
          <CollapseCard title="3. Facilities" summary={`${site.facilities.items.length} listed`} bodyClassName="form-grid">
            <FacilitiesEditor value={site.facilities} set={set("facilities")} library={library} />
          </CollapseCard>
          <CollapseCard title="4. Plans" summary={site.plans.show ? "Prices shown" : "Hidden"} bodyClassName="form-grid">
            <PlansEditor value={site.plans} set={set("plans")} />
          </CollapseCard>
          <CollapseCard title="5. Coaches" summary={trainersCount ? `${trainersCount} added` : "Hidden until you add one"} bodyClassName="form-grid">
            <TrainersEditor value={site.trainers} set={set("trainers")} library={library} />
          </CollapseCard>
          <CollapseCard title="6. Gallery" summary={`${site.gallery.images.length} photos`} bodyClassName="form-grid">
            <GalleryEditor value={site.gallery} set={set("gallery")} library={library} />
          </CollapseCard>
          <CollapseCard title="7. Timings and location" summary={site.visit.hours.map((h) => h.days).join(", ") || "No timings"} forceOpen={badMap} bodyClassName="form-grid">
            <VisitEditor value={site.visit} set={set("visit")} />
          </CollapseCard>
          <CollapseCard title="8. Last call to join" summary={site.cta.heading} bodyClassName="form-grid">
            <FinaleEditor value={site.cta} set={set("cta")} library={library} />
          </CollapseCard>
        </div>

        <div className="ws-savebar" data-shown={dirty || undefined} aria-hidden={!dirty || undefined}>
          <span>You have unsaved changes</span>
          <Button variant="ghost" onClick={() => setSite(JSON.parse(saved) as GymSite)} disabled={!dirty || saving} tabIndex={dirty ? 0 : -1}>
            Discard
          </Button>
          <Button variant="accent" loading={saving} onClick={save} disabled={!dirty} tabIndex={dirty ? 0 : -1}>
            Save
          </Button>
        </div>
        </>
      ) : (
        <UpgradeNote feature="websiteEdit" />
      )}
    </div>
  );
}
