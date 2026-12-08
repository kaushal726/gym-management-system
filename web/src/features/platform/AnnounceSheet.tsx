/* The platform admin writes a notice for one group (gym owners, or the CTO) from a template: a new feature, a payment reminder, or a simple
 * message. It opens as a bottom sheet for each of them the next time they open the app, until they tap OK, and can also go out as a push.
 * The form shows a live preview, then who would get it, and only sends after a second tap. */
import { useEffect, useState } from "react";
import { PiMegaphoneSimpleBold } from "react-icons/pi";
import {
  ANNOUNCEMENT_ARTS,
  ANNOUNCEMENT_AUDIENCES,
  ANNOUNCEMENT_LIMITS,
  ANNOUNCEMENT_TEMPLATES,
  ART_LABEL,
  AUDIENCE_LABEL,
  TEMPLATE_FIELDS,
  TEMPLATE_LABEL,
  emptyDesign,
  type AnnouncementAudience,
  type AnnouncementDesign,
  type AnnouncementInput,
  type AnnouncementReach,
  type AnnouncementTemplate,
} from "../../../../shared/announcements.ts";
import { api, announceError, errorMessage } from "../../lib/api.ts";
import { Button } from "../../components/ui/Button.tsx";
import { Segmented, Switch, TextAreaField, TextField } from "../../components/ui/Field.tsx";
import { Notice } from "../../components/ui/Feedback.tsx";
import { Sheet } from "../../components/ui/Sheet.tsx";
import { useToast } from "../../components/ui/Toast.tsx";
import { NoticeView } from "../announcements/NoticeView.tsx";

const AUDIENCES = ANNOUNCEMENT_AUDIENCES.map((a) => ({ value: a, label: AUDIENCE_LABEL[a] }));
const TEMPLATES = ANNOUNCEMENT_TEMPLATES.map((t) => ({ value: t, label: TEMPLATE_LABEL[t] }));
const ARTS = ANNOUNCEMENT_ARTS.map((a) => ({ value: a, label: ART_LABEL[a] }));

/** The three step / strip boxes, always as a fixed number of strings so the inputs stay put while typing. */
const padded = (items: string[], count: number) => Array.from({ length: count }, (_, i) => items[i] ?? "");

export function AnnounceSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast();
  const [audience, setAudience] = useState<AnnouncementAudience>("OWNERS");
  const [template, setTemplate] = useState<AnnouncementTemplate>("FEATURE");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [design, setDesign] = useState<AnnouncementDesign>(emptyDesign("FEATURE"));
  const [push, setPush] = useState(true);
  const [reach, setReach] = useState<AnnouncementReach | null>(null);
  const [busy, setBusy] = useState(false);
  const fields = TEMPLATE_FIELDS[template];

  useEffect(() => {
    if (!open) return;
    setAudience("OWNERS");
    setTemplate("FEATURE");
    setTitle("");
    setBody("");
    setDesign(emptyDesign("FEATURE"));
    setPush(true);
    setReach(null);
  }, [open]);

  const edit = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    setReach(null);
  };
  const editDesign = (change: Partial<AnnouncementDesign>) => edit(setDesign)({ ...design, ...change });
  const editHeadline = (part: keyof AnnouncementDesign["headline"], value: string) => editDesign({ headline: { ...design.headline, [part]: value } });
  const editList = (key: "strip" | "steps", count: number, index: number, value: string) => {
    const list = padded(design[key], count);
    list[index] = value;
    editDesign({ [key]: list });
  };
  const pickTemplate = (next: AnnouncementTemplate) => {
    edit(setTemplate)(next);
    setDesign((d) => ({ ...d, art: TEMPLATE_FIELDS[next].defaultArt }));
  };

  const call = async (send: boolean) => {
    if (title.trim() === "" || body.trim() === "" || (fields.designed && design.headline.highlight.trim() === "")) {
      announceError("Please fill in the headline word, title and message.");
      return;
    }
    setBusy(true);
    try {
      const input: AnnouncementInput = { audience, template, title, body, ...(fields.designed ? { design } : {}), push, send };
      const result = await api.post<AnnouncementReach>("/platform/announcements", input);
      if (!send) return setReach(result);
      toast(push ? `Sent. ${result.reached ?? 0} phones notified` : "Sent");
      onClose();
    } catch (err) {
      announceError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const { headline } = design;
  return (
    <Sheet
      open={open}
      title="Send a notice"
      description="It opens as a sheet when they next open the app, until they tap OK."
      wide
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          {reach ? (
            <Button variant="primary" icon={<PiMegaphoneSimpleBold />} loading={busy} disabled={reach.people === 0} onClick={() => void call(true)}>
              Send to {reach.people}
            </Button>
          ) : (
            <Button variant="primary" loading={busy} onClick={() => void call(false)}>
              Check who gets it
            </Button>
          )}
        </>
      }
    >
      <div className="form-grid">
        <Segmented label="For" value={audience} onChange={edit(setAudience)} options={AUDIENCES} />
        <Segmented label="Template" value={template} onChange={pickTemplate} options={TEMPLATES} />
        <TextField label="Title" hint="Shown on the push and the sheet's heading for a simple message." value={title} maxLength={ANNOUNCEMENT_LIMITS.title} onChange={(e) => edit(setTitle)(e.target.value)} />
        {fields.designed && (
          <>
            <div className="field">
              <span className="field__label">Poster headline</span>
              <div className="form-grid form-grid--3">
                <TextField label="Top line" optional value={headline.top} maxLength={ANNOUNCEMENT_LIMITS.headlinePart} onChange={(e) => editHeadline("top", e.target.value)} />
                <TextField label="Highlighted word" value={headline.highlight} maxLength={ANNOUNCEMENT_LIMITS.headlinePart} onChange={(e) => editHeadline("highlight", e.target.value)} />
                <TextField label="Bottom line" optional value={headline.bottom} maxLength={ANNOUNCEMENT_LIMITS.headlinePart} onChange={(e) => editHeadline("bottom", e.target.value)} />
              </div>
            </div>
            <Segmented label="Picture" value={design.art} onChange={(art) => editDesign({ art })} options={ARTS} />
            {fields.sticker && <TextField label="Sticker" optional value={design.sticker} maxLength={ANNOUNCEMENT_LIMITS.sticker} onChange={(e) => editDesign({ sticker: e.target.value })} />}
          </>
        )}
        <TextAreaField label="Message" rows={4} value={body} maxLength={ANNOUNCEMENT_LIMITS.body} onChange={(e) => edit(setBody)(e.target.value)} />
        {fields.strip && (
          <div className="field">
            <span className="field__label">
              Banner words <small>(optional)</small>
            </span>
            <div className="form-grid form-grid--3">
              {padded(design.strip, ANNOUNCEMENT_LIMITS.stripItems).map((item, i) => (
                <TextField key={i} label={`Word ${i + 1}`} value={item} maxLength={ANNOUNCEMENT_LIMITS.stripItem} onChange={(e) => editList("strip", ANNOUNCEMENT_LIMITS.stripItems, i, e.target.value)} />
              ))}
            </div>
          </div>
        )}
        {fields.steps && (
          <div className="field">
            <span className="field__label">
              Steps <small>(optional)</small>
            </span>
            <div className="form-grid form-grid--3">
              {padded(design.steps, ANNOUNCEMENT_LIMITS.steps).map((item, i) => (
                <TextField key={i} label={`Step ${i + 1}`} value={item} maxLength={ANNOUNCEMENT_LIMITS.step} onChange={(e) => editList("steps", ANNOUNCEMENT_LIMITS.steps, i, e.target.value)} />
              ))}
            </div>
          </div>
        )}
        <Switch checked={push} onChange={edit(setPush)} label="Also send a push" hint="Reaches phones that have notifications on. The sheet shows for everyone either way." />
        {(body.trim() !== "" || fields.designed) && (
          <div className="field">
            <span className="field__label">Preview</span>
            <div className="announce-preview">
              <NoticeView notice={{ body, design: fields.designed ? design : null }} />
            </div>
          </div>
        )}
        {reach && (
          <Notice tone="info">
            {reach.people} {reach.people === 1 ? "person" : "people"} will see the sheet. {push ? `${reach.withDevices} will also get a push.` : ""} It cannot be taken back once sent.
          </Notice>
        )}
      </div>
    </Sheet>
  );
}
