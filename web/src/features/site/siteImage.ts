/* Turns a site picture ("d:<key>" or "p:<id>") into what an <img> needs. Default photos come in a wide and a tall cut at two
 * sizes each, so a phone gets the tall one and a laptop the wide one; an uploaded photo has one file. */
import { photoUrl, type DefaultPhotoKey, type SiteImage } from "../../../../shared/site.ts";

export type ImageShape = "wide" | "tall";

export interface ImageSource {
  src: string;
  srcSet?: string;
}

const SIZES: Record<ImageShape, readonly [number, number]> = { wide: [1280, 2400], tall: [720, 1280] };

function defaultFile(key: DefaultPhotoKey, shape: ImageShape, px: number): string {
  return `/gyms/default/${key}-${shape}-${px}.webp`;
}

export function imageSource(image: SiteImage, gymId: string, shape: ImageShape = "wide"): ImageSource {
  if (image.startsWith("p:")) return { src: photoUrl(gymId, image.slice(2)) };
  const key = image.slice(2) as DefaultPhotoKey;
  const [small, large] = SIZES[shape];
  return { src: defaultFile(key, shape, small), srcSet: `${defaultFile(key, shape, small)} ${small}w, ${defaultFile(key, shape, large)} ${large}w` };
}

/** A small preview of any picture, for the editor's thumbnails. */
export function thumbSource(image: SiteImage, gymId: string): string {
  return image.startsWith("p:") ? photoUrl(gymId, image.slice(2)) : defaultFile(image.slice(2) as DefaultPhotoKey, "tall", SIZES.tall[0]);
}
