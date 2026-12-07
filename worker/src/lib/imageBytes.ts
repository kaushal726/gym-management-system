/* Reading an uploaded image safely: the formats a phone's compressed picture can arrive in (WebP, or JPEG from browsers that
 * can't write WebP, like Safari), what the bytes really are (never what the client says), and the base64 body they come in. */
import { badInput } from "./http.ts";

export const IMAGE_TYPES = {
  webp: { ext: "webp", contentType: "image/webp" },
  jpeg: { ext: "jpg", contentType: "image/jpeg" },
} as const;
export type ImageType = keyof typeof IMAGE_TYPES;

/** Ids are uppercase base-32 (lib/ids.ts); anything else in an image address is not ours. */
export const ID_PATTERN = /^[0-9A-Z]{10,40}$/;

/** What the bytes really are, by their first bytes: WebP starts "RIFF....WEBP", JPEG FF D8 FF. */
export function imageTypeOf(bytes: Uint8Array): ImageType | null {
  const tag = (from: number) => String.fromCharCode(...bytes.subarray(from, from + 4));
  if (bytes.length > 12 && tag(0) === "RIFF" && tag(8) === "WEBP") return "webp";
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  return null;
}

/** The picture in a request body: base64 of at most `maxBytes`, of a known image type. Anything else is a 400 on `field`. */
export function readImage(data: unknown, maxBytes: number, field: string, tooLarge: string, unreadable: string): { bytes: Uint8Array; type: ImageType } {
  if (typeof data !== "string" || data.length === 0 || data.length > Math.ceil((maxBytes * 4) / 3) + 4) throw badInput(field, tooLarge);
  let bytes: Uint8Array;
  try {
    const binary = atob(data);
    bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  } catch {
    throw badInput(field, unreadable);
  }
  const type = imageTypeOf(bytes);
  if (!type) throw badInput(field, unreadable);
  if (bytes.length > maxBytes) throw badInput(field, tooLarge);
  return { bytes, type };
}
