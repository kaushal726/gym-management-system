/* The maths of a number that counts up on screen. Kept apart from the React part so it can be tested on its own. */

export interface CountUpFrame {
  from: number;
  to: number;
  /** How far through the count it is, 0 to 1. */
  progress: number;
  /** Intermediate numbers are multiples of this. Money counts in whole rupees, so the paise are not shown flickering by. */
  step?: number;
}

/**
 * The number to show part-way through. It eases out, stays a multiple of `step` on the way, never goes past either end,
 * and lands exactly on `to` (paise included) when the count is finished.
 */
export function countUpValue({ from, to, progress, step = 1 }: CountUpFrame): number {
  if (progress >= 1) return to;
  const t = Math.max(0, progress);
  const eased = 1 - Math.pow(1 - t, 3);
  const raw = (from + (to - from) * eased) / step;
  // Round toward the target, so a stepped number never runs past it (an amount under one step stays at the start until it lands).
  const stepped = (to >= from ? Math.floor(raw) : Math.ceil(raw)) * step;
  return Math.min(Math.max(stepped, Math.min(from, to)), Math.max(from, to));
}
