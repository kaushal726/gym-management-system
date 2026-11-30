import { describe, expect, it } from "vitest";
import { PAISE_PER_RUPEE, formatRupees } from "../shared/money.ts";
import { countUpValue } from "../web/src/lib/countUp.ts";

const PROGRESS = Array.from({ length: 101 }, (_, i) => i / 100);
/** Amounts the way they arrive from the API, whole rupees and odd paise alike. */
const AMOUNTS = [0, 50, 99, 100, 1234, 3_500_00, 5_020_19, 16_286_67, 20_500_00, 2_000_000_00 + 7];

describe("countUpValue", () => {
  it("starts at the start, ends exactly on the target, and stays between the two", () => {
    for (const to of AMOUNTS) {
      for (const from of [0, 100, to]) {
        for (const step of [1, PAISE_PER_RUPEE]) {
          const [lo, hi] = [Math.min(from, to), Math.max(from, to)];
          for (const progress of PROGRESS) {
            const v = countUpValue({ from, to, progress, step });
            expect(v).toBeGreaterThanOrEqual(lo);
            expect(v).toBeLessThanOrEqual(hi);
          }
          expect(countUpValue({ from, to, progress: 1, step })).toBe(to);
          expect(countUpValue({ from, to, progress: 2, step })).toBe(to);
        }
      }
    }
  });

  it("never goes backwards while counting up", () => {
    for (const to of AMOUNTS) {
      let last = -1;
      for (const progress of PROGRESS) {
        const v = countUpValue({ from: 0, to, progress, step: PAISE_PER_RUPEE });
        expect(v).toBeGreaterThanOrEqual(last);
        last = v;
      }
    }
  });

  it("counts money in whole rupees: no paise flicker by, and the text never grows wider than the final amount", () => {
    for (const to of AMOUNTS) {
      const finalText = formatRupees(to);
      for (const progress of PROGRESS) {
        if (progress >= 1) continue;
        const v = countUpValue({ from: 0, to, progress, step: PAISE_PER_RUPEE });
        expect(v % PAISE_PER_RUPEE, `${to} at ${progress}`).toBe(0);
        const text = formatRupees(v);
        expect(text, `${to} at ${progress}`).not.toContain(".");
        expect(text.length).toBeLessThanOrEqual(finalText.length);
      }
    }
  });

  it("keeps plain counts (members, follow-ups) one by one", () => {
    const seen = new Set(PROGRESS.map((progress) => countUpValue({ from: 0, to: 31, progress })));
    expect(Math.max(...seen)).toBe(31);
    expect([...seen].every(Number.isInteger)).toBe(true);
  });
});
