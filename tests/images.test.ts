import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SITE_LIMITS } from "../shared/site.ts";

/** Photos the gym websites and the promotion page load. App icons are not photos and are left out. */
const PHOTO_DIRS = ["web/public/gyms/default", "web/public/gym-membership-management-software/img"];
const PHOTO = /\.(jpe?g|webp|png)$/i;

describe("photos", () => {
  it("are each at most 100 KB, the same cap as gym uploads", () => {
    expect(SITE_LIMITS.photoBytes).toBe(100 * 1024);
    const files = PHOTO_DIRS.flatMap((dir) => readdirSync(dir).filter((f) => PHOTO.test(f)).map((f) => join(dir, f)));
    expect(files.length).toBeGreaterThan(20);
    for (const file of files) expect(statSync(file).size, file).toBeLessThanOrEqual(SITE_LIMITS.photoBytes);
  });
});
