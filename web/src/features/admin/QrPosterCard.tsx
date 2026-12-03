/* A QR poster with its actions: download a ready PNG, share it (where the phone can share files), copy the link, and print.
 * The join QR (Gym QR page) and the website QR (Website page) both use it. */
import { useState } from "react";
import { PiCopyBold, PiDownloadSimpleBold, PiPrinterBold, PiShareNetworkBold } from "react-icons/pi";
import { errorMessage } from "../../lib/api.ts";
import { buildQrPoster, downloadBlob, type QrPosterInput } from "../../lib/qrPoster.ts";
import { QrPosterView } from "../../components/ui/QrPosterView.tsx";
import { useToast } from "../../components/ui/Toast.tsx";
import { ActionTile, ActionTiles } from "../../components/ui/ActionTile.tsx";

type Busy = "download" | "share" | null;

function canShareFiles(): boolean {
  return typeof navigator.canShare === "function" && navigator.canShare({ files: [new File([""], "x.png", { type: "image/png" })] });
}

export function QrPosterCard({ poster, fileName, printHref }: { poster: QrPosterInput; fileName: string; printHref?: string }) {
  const toast = useToast();
  const [busy, setBusy] = useState<Busy>(null);
  const makeImage = () => buildQrPoster(poster);

  const download = async () => {
    setBusy("download");
    try {
      downloadBlob(await makeImage(), fileName);
      toast("QR image downloaded");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(null);
    }
  };

  const share = async () => {
    setBusy("share");
    try {
      const file = new File([await makeImage()], fileName, { type: "image/png" });
      await navigator.share({ files: [file], title: poster.gymName, text: `${poster.lead}: ${poster.joinUrl}` });
    } catch (err) {
      if (!(err instanceof DOMException && err.name === "AbortError")) toast(errorMessage(err), "error");
    } finally {
      setBusy(null);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(poster.joinUrl);
      toast("Link copied");
    } catch {
      toast("Couldn't copy. Press and hold the link to copy it.", "error");
    }
  };

  return (
    <section className="card qr-card enter">
      <QrPosterView {...poster} />
      <ActionTiles>
        <ActionTile tone="primary" icon={<PiDownloadSimpleBold />} label="Download" loading={busy === "download"} disabled={busy !== null} onClick={() => void download()} />
        {canShareFiles() && <ActionTile icon={<PiShareNetworkBold />} label="Share" loading={busy === "share"} disabled={busy !== null} onClick={() => void share()} />}
        <ActionTile icon={<PiCopyBold />} label="Copy link" onClick={() => void copy()} />
        {printHref && <ActionTile href={printHref} icon={<PiPrinterBold />} label="Print" />}
      </ActionTiles>
    </section>
  );
}
