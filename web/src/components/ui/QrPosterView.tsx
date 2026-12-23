/* The gym's join poster as an image on screen. It is the very drawing that gets downloaded and printed. */
import { useEffect, useRef, useState } from "react";
import { DEFAULT_POSTER_THEME, POSTER_HEIGHT, POSTER_WIDTH, drawQrPoster, type QrPosterInput } from "../../lib/qrPoster.ts";
import { Skeleton } from "./Feedback.tsx";

export function QrPosterView({ gymId, gymName, joinUrl, lead, steps, theme = DEFAULT_POSTER_THEME }: QrPosterInput) {
  const stepsKey = steps?.join("|") ?? "";
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    setFailed(false);
    // Drawn off screen first: the old poster stays up until the new one is done, and a slow older drawing can't replace a newer one.
    const draft = document.createElement("canvas");
    drawQrPoster(draft, { gymId, gymName, joinUrl, lead, steps, theme })
      .then(() => {
        const shown = canvas.current;
        if (!current || !shown) return;
        shown.width = draft.width;
        shown.height = draft.height;
        shown.getContext("2d")?.drawImage(draft, 0, 0);
        setReady(true);
      })
      .catch(() => {
        if (!current) return;
        setReady(false);
        setFailed(true);
      });
    return () => {
      current = false;
    };
    // stepsKey stands for `steps`, so a new array with the same steps doesn't redraw.
  }, [gymId, gymName, joinUrl, lead, stepsKey, theme]);

  return (
    <div className={`qr-poster qr-poster--${theme}`} style={{ aspectRatio: `${POSTER_WIDTH} / ${POSTER_HEIGHT}` }}>
      {!ready && !failed && <Skeleton height="100%" radius={28} />}
      {failed && <p className="muted">Couldn't draw the poster on this device.</p>}
      <canvas ref={canvas} className="qr-poster__canvas" role="img" aria-label={`QR poster for ${gymName}`} hidden={!ready} />
    </div>
  );
}
