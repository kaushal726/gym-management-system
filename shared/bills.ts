/* The photo of a bill kept with a payment. Phones shrink it before upload, so a bill costs about 20 KB of storage and the
 * server refuses anything over 30 KB. */
export const BILL_LIMITS = {
  /** Longest side of the saved picture, in pixels; the phone shrinks bigger ones first. */
  maxSide: 1200,
  /** The smallest the phone may shrink the picture to; a bill stays readable well below a website photo's size. */
  minSide: 360,
  /** What the phone compresses to. */
  targetBytes: 20 * 1024,
  /** The most the server accepts, so a slightly heavier picture still saves. */
  maxBytes: 30 * 1024,
} as const;

/** Where the app reads a payment's bill picture. */
export const billUrl = (gymId: string, paymentId: string) => `/api/gyms/${gymId}/payments/${paymentId}/bill`;
