/* Gym QR: the join code inside the app, with one-tap download (a ready PNG), share, copy link and print. */
import { useAdmin } from "./AdminShell.tsx";
import { QrPosterCard } from "./QrPosterCard.tsx";

export function GymQrPage() {
  const { gym } = useAdmin();
  const joinUrl = `${window.location.origin}/g/${gym.slug}`;
  const lead = gym.checkinEnabled ? "Scan to join or check in" : "Scan to join";

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Gym QR</h1>
          <p>Put it at the desk and the entrance. New members scan it to sign up{gym.checkinEnabled ? ", members scan it to check in" : ""}.</p>
        </div>
      </div>
      <QrPosterCard poster={{ gymId: gym.id, gymName: gym.name, joinUrl, lead }} fileName={`${gym.slug}-qr.png`} printHref={`/poster/${gym.slug}`} />
    </div>
  );
}
