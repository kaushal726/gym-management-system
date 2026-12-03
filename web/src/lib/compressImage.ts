/* Shrinks a photo on the phone before it is uploaded: its longest side down to `maxSide`, turned the right way up, then
 * saved as WebP (JPEG where the browser can't write WebP, like Safari), lowering the quality until it fits `maxBytes`.
 * A 6 MB camera photo usually ends up around 200-400 KB. */

/** Quality steps tried in turn until the file is small enough. */
const QUALITIES = [0.82, 0.74, 0.66, 0.58, 0.5] as const;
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

/** The photo, shrunk and compressed, as base64 ready for the upload body. */
export async function compressImage(file: File, maxSide: number, maxBytes: number): Promise<string> {
  const source = await decode(file);
  const width = "naturalWidth" in source ? source.naturalWidth : source.width;
  const height = "naturalHeight" in source ? source.naturalHeight : source.height;
  const scale = Math.min(1, maxSide / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This photo could not be read. Please pick another one.");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  if ("close" in source) source.close();

  for (const type of FORMATS) {
    for (const quality of QUALITIES) {
      const blob = await toBlob(canvas, type, quality);
      if (!blob || blob.type !== type) break; // This browser can't write this format: try the next one.
      if (blob.size <= maxBytes) return blobToBase64(blob);
    }
  }
  throw new PhotoTooLargeError("This photo is too large. Please pick a smaller one.");
}
