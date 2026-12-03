/* /site-preview/:gymId (owner) — the gym's website exactly as visitors will see it, with what is saved now, even before
 * it is published. A thin bar on top says it is a preview. */
import { PiArrowLeftBold, PiArrowsClockwiseBold, PiEyeBold } from "react-icons/pi";
import type { GymSiteEditor } from "../../../../shared/api.ts";
import { useApi } from "../../lib/useApi.ts";
import { StatusScreen } from "../../components/layout/StatusScreen.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { GymSiteView } from "./GymSiteView.tsx";

export function SitePreviewPage({ gymId }: { gymId: string }) {
  const editor = useApi<GymSiteEditor>(`/gyms/${gymId}/site`);
  if (editor.loading && !editor.data) return <div className="gs gs--loading" aria-busy="true" aria-label="Loading" />;
  if (editor.error || !editor.data) {
    return (
      <StatusScreen
        art="lost"
        title="Couldn't load the preview"
        text={editor.error?.message ?? "Please try again."}
        actions={
          <Button variant="primary" icon={<PiArrowsClockwiseBold />} onClick={editor.reload}>
            Try again
          </Button>
        }
      />
    );
  }
  return (
    <>
      <div className="gs-preview-bar" role="status">
        <a href={`/admin/${gymId}/website`} className="gs-preview-bar__back">
          <PiArrowLeftBold aria-hidden />
          Edit
        </a>
        <span>
          <PiEyeBold aria-hidden />
          {editor.data.publishedAt ? "Preview of saved changes" : "Preview. Not published yet"}
        </span>
      </div>
      <GymSiteView page={editor.data.preview} />
    </>
  );
}
