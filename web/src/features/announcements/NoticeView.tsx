/* What a notice looks like inside its sheet: a poster for a designed template, or plain text for a simple message. The owner sheet shows it
 * and the console form previews it, so what the admin sees is what the owners get. */
import type { Announcement } from "../../../../shared/announcements.ts";
import { NoticeArt } from "./NoticeArt.tsx";

type NoticeContent = Pick<Announcement, "body" | "design">;

export function NoticeView({ notice }: { notice: NoticeContent }) {
  const { design } = notice;
  if (!design) return <p className="announce__body">{notice.body}</p>;
  const { headline } = design;
  return (
    <div className="announce-poster">
      <div className="announce-poster__stage">
        <div className="announce-poster__dots" aria-hidden />
        <NoticeArt art={design.art} />
        <p className="announce-poster__headline">
          {headline.top && <span>{headline.top}</span>}
          <span className="announce-poster__hl">{headline.highlight}</span>
          {headline.bottom && <span>{headline.bottom}</span>}
        </p>
        {design.sticker && <span className="announce-poster__sticker">{design.sticker}</span>}
      </div>
      {design.strip.length > 0 && (
        <div className="announce-poster__strip" aria-hidden>
          {design.strip.map((item, i) => (
            <span key={i}>
              {i > 0 && <i />}
              {item}
            </span>
          ))}
        </div>
      )}
      <p className="announce-poster__copy">{notice.body}</p>
      {design.steps.length > 0 && (
        <ol className="announce-poster__steps">
          {design.steps.map((step, i) => (
            <li key={i}>
              <em>{i + 1}</em>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
