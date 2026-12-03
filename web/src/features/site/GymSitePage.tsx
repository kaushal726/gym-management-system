/* /gym/:slug — a gym's public website. Anyone can open it, no sign-in; it exists once the owner has published it. */
import { useEffect } from "react";
import { PiArrowsClockwiseBold } from "react-icons/pi";
import type { GymSitePage as GymSitePageData } from "../../../../shared/api.ts";
import { useApi } from "../../lib/useApi.ts";
import { StatusScreen } from "../../components/layout/StatusScreen.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { GymSiteView } from "./GymSiteView.tsx";

function SiteSkeleton() {
  return (
    <div className="gs gs--loading" aria-busy="true" aria-label="Loading">
      <div className="gs-hero gs-hero--skeleton">
        <div className="gs-hero__body">
          <span className="gs-skel" style={{ width: "40%", height: 16 }} />
          <span className="gs-skel" style={{ width: "80%", height: 72 }} />
          <span className="gs-skel" style={{ width: "60%", height: 72 }} />
          <span className="gs-skel" style={{ width: 180, height: 52, borderRadius: 999 }} />
        </div>
      </div>
    </div>
  );
}

export function GymSitePage({ slug }: { slug: string }) {
  const page = useApi<GymSitePageData>(`/public/gyms/${slug}/site`);
  const name = page.data?.gym.name;
  useEffect(() => {
    if (!name) return;
    const before = document.title;
    document.title = name;
    return () => {
      document.title = before;
    };
  }, [name]);

  if (page.loading && !page.data) return <SiteSkeleton />;
  if (page.error || !page.data) {
    const missing = (page.error as { status?: number } | null)?.status === 404;
    return missing ? (
      <StatusScreen art="lost" title="This page isn't available" text="The gym may not have published its website yet." />
    ) : (
      <StatusScreen
        art="lost"
        title="Couldn't load this page"
        text={page.error?.message ?? "Please try again."}
        actions={
          <Button variant="primary" icon={<PiArrowsClockwiseBold />} onClick={page.reload}>
            Try again
          </Button>
        }
      />
    );
  }
  return <GymSiteView page={page.data} />;
}
