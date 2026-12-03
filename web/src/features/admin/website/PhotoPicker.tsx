/* Picking a picture for a website section: the gym's own uploaded photos and GymDesk's default ones in one sheet, with an
 * upload tile that shrinks the photo on the phone first. One picture for most sections, several for the gallery. */
import { useRef, useState } from "react";
import { PiCheckBold, PiImageBold, PiPlusBold, PiTrashBold, PiUploadSimpleBold } from "react-icons/pi";
import type { SitePhoto } from "../../../../../shared/api.ts";
import { DEFAULT_PHOTO_KEYS, SITE_LIMITS, type SiteImage } from "../../../../../shared/site.ts";
import { api, errorMessage } from "../../../lib/api.ts";
import { compressImage } from "../../../lib/compressImage.ts";
import { Button } from "../../../components/ui/Button.tsx";
import { Sheet } from "../../../components/ui/Sheet.tsx";
import { useToast } from "../../../components/ui/Toast.tsx";
import { thumbSource } from "../../site/siteImage.ts";

export interface PhotoLibrary {
  gymId: string;
  photos: SitePhoto[];
  /** Adds an uploaded photo to the list the editor knows about. */
  onUploaded: (photo: SitePhoto) => void;
  /** Removes a photo for good; resolves once the server has. */
  onRemove: (photoId: string) => Promise<void>;
  /** Photos some section shows, so removing one of them asks first. */
  inUse: ReadonlySet<string>;
}

const DEFAULTS: SiteImage[] = DEFAULT_PHOTO_KEYS.map((k) => `d:${k}` as const);

function Thumb({ image, gymId, picked, onPick, label }: { image: SiteImage; gymId: string; picked: boolean; onPick: () => void; label: string }) {
  return (
    <button type="button" className="ws-thumb" aria-pressed={picked} aria-label={label} onClick={onPick}>
      <img src={thumbSource(image, gymId)} alt="" loading="lazy" />
      <span className="ws-thumb__tick" aria-hidden>
        <PiCheckBold />
      </span>
    </button>
  );
}

function PickerSheet({
  open,
  title,
  library,
  isPicked,
  onPick,
  onClose,
  multi,
}: {
  open: boolean;
  title: string;
  library: PhotoLibrary;
  isPicked: (image: SiteImage) => boolean;
  onPick: (image: SiteImage) => void;
  onClose: () => void;
  multi: boolean;
}) {
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const full = library.photos.length >= SITE_LIMITS.photos;

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const data = await compressImage(file, SITE_LIMITS.photoMaxSide, SITE_LIMITS.photoBytes);
      const photo = await api.post<SitePhoto>(`/gyms/${library.gymId}/site/photos`, { data });
      library.onUploaded(photo);
      onPick(`p:${photo.id}`);
      toast("Photo added");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setUploading(false);
      if (input.current) input.current.value = "";
    }
  };

  const remove = async (id: string) => {
    if (library.inUse.has(id) && !window.confirm("This photo is on your website. Remove it? Those sections will show a GymDesk photo instead.")) return;
    setRemoving(id);
    try {
      await library.onRemove(id);
      toast("Photo removed");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setRemoving(null);
    }
  };

  return (
    <Sheet open={open} title={title} description={multi ? "Tap photos to add or remove them." : "Tap a photo to use it."} onClose={onClose} wide footer={<Button variant="primary" block onClick={onClose}>Done</Button>}>
      <div className="ws-picker">
        <section>
          <div className="ws-picker__head">
            <h3>Your photos</h3>
            <span className="muted">
              {library.photos.length} / {SITE_LIMITS.photos}
            </span>
          </div>
          <div className="ws-grid">
            <button type="button" className="ws-upload" onClick={() => input.current?.click()} disabled={uploading || full}>
              {uploading ? <span className="spinner" aria-hidden /> : <PiUploadSimpleBold aria-hidden />}
              <span>{uploading ? "Uploading…" : full ? "Photo limit reached" : "Upload photo"}</span>
            </button>
            {library.photos.map((p) => (
              <div key={p.id} className="ws-own">
                <Thumb image={`p:${p.id}`} gymId={library.gymId} picked={isPicked(`p:${p.id}`)} onPick={() => onPick(`p:${p.id}`)} label="Your photo" />
                <button type="button" className="ws-own__remove" aria-label="Remove photo" onClick={() => remove(p.id)} disabled={removing === p.id}>
                  {removing === p.id ? <span className="spinner" aria-hidden /> : <PiTrashBold aria-hidden />}
                </button>
              </div>
            ))}
          </div>
          <input ref={input} type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0])} />
          <p className="ws-picker__hint">Photos are made smaller on your phone before upload, so they load fast for visitors.</p>
        </section>
        <section>
          <div className="ws-picker__head">
            <h3>GymDesk photos</h3>
          </div>
          <div className="ws-grid">
            {DEFAULTS.map((img) => (
              <Thumb key={img} image={img} gymId={library.gymId} picked={isPicked(img)} onPick={() => onPick(img)} label="GymDesk photo" />
            ))}
          </div>
        </section>
      </div>
    </Sheet>
  );
}

/** One picture, shown as a wide preview with a button to change it. */
export function PhotoField({ label, value, onChange, library }: { label: string; value: SiteImage; onChange: (v: SiteImage) => void; library: PhotoLibrary }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="ws-photo-field">
      <span className="field__label">{label}</span>
      <button type="button" className="ws-photo" onClick={() => setOpen(true)}>
        <img src={thumbSource(value, library.gymId)} alt="" />
        <span className="ws-photo__change">
          <PiImageBold aria-hidden />
          Change photo
        </span>
      </button>
      <PickerSheet
        open={open}
        title={label}
        library={library}
        multi={false}
        isPicked={(img) => img === value}
        onPick={(img) => {
          onChange(img);
          setOpen(false);
        }}
        onClose={() => setOpen(false)}
      />
    </div>
  );
}

/** A small optional picture, for a coach: a round preview, empty until one is picked. */
export function SmallPhotoField({ value, onChange, library, label }: { value: SiteImage | null; onChange: (v: SiteImage | null) => void; library: PhotoLibrary; label: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="ws-face" onClick={() => setOpen(true)} aria-label={label}>
        {value ? <img src={thumbSource(value, library.gymId)} alt="" /> : <PiPlusBold aria-hidden />}
      </button>
      <PickerSheet
        open={open}
        title={label}
        library={library}
        multi={false}
        isPicked={(img) => img === value}
        onPick={(img) => {
          onChange(img === value ? null : img);
          setOpen(false);
        }}
        onClose={() => setOpen(false)}
      />
    </>
  );
}

/** Several pictures in order, for the gallery: tap to add, tap again to take out. */
export function GalleryField({ value, onChange, library }: { value: SiteImage[]; onChange: (v: SiteImage[]) => void; library: PhotoLibrary }) {
  const [open, setOpen] = useState(false);
  const toggle = (img: SiteImage) => {
    if (value.includes(img)) onChange(value.filter((v) => v !== img));
    else if (value.length < SITE_LIMITS.gallery) onChange([...value, img]);
  };
  return (
    <div className="ws-photo-field">
      <span className="field__label">
        Photos ({value.length} / {SITE_LIMITS.gallery})
      </span>
      <div className="ws-strip">
        {value.map((img) => (
          <img key={img} src={thumbSource(img, library.gymId)} alt="" />
        ))}
        <button type="button" className="ws-strip__add" onClick={() => setOpen(true)}>
          <PiPlusBold aria-hidden />
          <span>{value.length ? "Edit" : "Add photos"}</span>
        </button>
      </div>
      <PickerSheet open={open} title="Gallery photos" library={library} multi isPicked={(img) => value.includes(img)} onPick={toggle} onClose={() => setOpen(false)} />
    </div>
  );
}
