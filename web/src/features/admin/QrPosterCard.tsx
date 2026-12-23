/* A QR poster with its actions: pick light or dark, download a ready PNG, share it (where the phone can share files), copy the link, and print.
 * The join QR (Gym QR page) and the website QR (Website page) both use it. */
import { useState } from "react";
import { PiCopyBold, PiDownloadSimpleBold, PiPrinterBold, PiShareNetworkBold } from "react-icons/pi";
import { errorMessage } from "../../lib/api.ts";
import type { Theme } from "../../lib/theme.ts";
import { DEFAULT_POSTER_THEME, buildQrPoster, downloadBlob, type QrPosterInput } from "../../lib/qrPoster.ts";
import { QrPosterView } from "../../components/ui/QrPosterView.tsx";
import { useToast } from "../../components/ui/Toast.tsx";
import { ActionTile, ActionTiles } from "../../components/ui/ActionTile.tsx";
import { Segmented } from "../../components/ui/Field.tsx";

type Busy = "download" | "share" | null;

const THEMES: readonly { value: Theme; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

function canShareFiles(): boolean {
  return typeof navigator.canShare === "function" && navigator.canShare({ files: [new File([""], "x.png", { type: "image/png" })] });
}

interface Props {
  poster: Omit<QrPosterInput, "theme">;
  /** The downloaded file's name without its ending: the look and ".png" are added. */
  fileBase: string;
  /** The page that prints this poster; it is told the look as `?theme=`. */
  printHref?: string;
}

export function QrPosterCard({ poster, fileBase, printHref }: Props) {
  const toast = useToast();
  const [busy, setBusy] = useState<Busy>(null);
  const [theme, setTheme] = useState<Theme>(DEFAULT_POSTER_THEME);
  const fileName = `${fileBase}-${theme}.png`;
  const makeImage = () => buildQrPoster({ ...poster, theme });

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
      <QrPosterView {...poster} theme={theme} />
      <div className="qr-card__side">
        <Segmented label="Poster colour" value={theme} onChange={setTheme} options={THEMES} />
        <ActionTiles>
          <ActionTile tone="primary" icon={<PiDownloadSimpleBold />} label="Download" loading={busy === "download"} disabled={busy !== null} onClick={() => void download()} />
          {canShareFiles() && <ActionTile icon={<PiShareNetworkBold />} label="Share" loading={busy === "share"} disabled={busy !== null} onClick={() => void share()} />}
          <ActionTile icon={<PiCopyBold />} label="Copy link" onClick={() => void copy()} />
          {printHref && <ActionTile href={`${printHref}?theme=${theme}`} icon={<PiPrinterBold />} label="Print" />}
        </ActionTiles>
      </div>
    </section>
  );
}
