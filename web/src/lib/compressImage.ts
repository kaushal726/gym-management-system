/* Shrinks a photo on the phone before it is uploaded: its longest side down to `maxSide`, turned the right way up, then
 * saved as WebP (JPEG where the browser can't write WebP, like Safari), lowering the quality until it fits `maxBytes`.
 * If even the lowest quality is too big, the photo is made smaller step by step and tried again. */

/** Quality steps tried in turn until the file is small enough. */
const QUALITIES = [0.8, 0.72, 0.64, 0.56, 0.48] as const;
/** Each size step makes the longest side this much smaller. */
const SIDE_STEP = 0.8;
/** Below this longest side a photo looks poor on a laptop, so it is not shrunk further. */
const MIN_SIDE = 480;
/** Formats in order of preference; the browser silently falls back to PNG for one it can't write, so the result is checked. */
const FORMATS = ["image/webp", "image/jpeg"] as const;

export class PhotoTooLargeError extends Error {}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

async function decode(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if ("createImageBitmap" in window) {
    try {
      return await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
      // Some browsers can't decode every format this way; the <img> route below still can.
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** Draws the photo with its longest side at `side` (never bigger than the original). */
function drawAt(source: CanvasImageSource, width: number, height: number, side: number): HTMLCanvasElement {
  const scale = Math.min(1, side / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This photo could not be read. Please pick another one.");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** The smallest-enough file at this size, in the first format the browser can write; null if none fits. */
async function encodeWithin(canvas: HTMLCanvasElement, maxBytes: number): Promise<Blob | null> {
  for (const type of FORMATS) {
    for (const quality of QUALITIES) {
      const blob = await toBlob(canvas, type, quality);
      if (!blob || blob.type !== type) break; // This browser can't write this format: try the next one.
      if (blob.size <= maxBytes) return blob;
    }
  }
  return null;
}

/** The photo, shrunk and compressed to at most `maxBytes`, as base64 ready for the upload body. `minSide` is the smallest it may be shrunk to. */
export async function compressImage(file: File, maxSide: number, maxBytes: number, minSide: number = MIN_SIDE): Promise<string> {
  const source = await decode(file);
  const width = "naturalWidth" in source ? source.naturalWidth : source.width;
  const height = "naturalHeight" in source ? source.naturalHeight : source.height;
  try {
    for (let side = maxSide; side >= minSide; side = Math.round(side * SIDE_STEP)) {
      const blob = await encodeWithin(drawAt(source, width, height, side), maxBytes);
      if (blob) return blobToBase64(blob);
    }
  } finally {
    if ("close" in source) source.close();
  }
  throw new PhotoTooLargeError("This photo is too large. Please pick a smaller one.");
}
