import { describe, expect, it } from "vitest";
import { isPlatformAdmin, isPlatformViewer } from "../worker/src/auth/guards.ts";
import type { Env } from "../worker/src/env.ts";

const env = { PLATFORM_ADMIN_EMAILS: "ceo@x.test", PLATFORM_VIEWER_EMAILS: " CTO@x.test, cfo@x.test " } as Env;

describe("platform roles", () => {
  it("lists admins and viewers by email, ignoring case and spaces", () => {
    expect(isPlatformAdmin(env, "CEO@x.test")).toBe(true);
    expect(isPlatformViewer(env, "cto@x.test")).toBe(true);
    expect(isPlatformViewer(env, "cfo@x.test")).toBe(true);
  });

  it("never lets a viewer act as an admin", () => {
    expect(isPlatformAdmin(env, "cto@x.test")).toBe(false);
  });

  it("an admin is never also a viewer, even when listed twice", () => {
    const both = { ...env, PLATFORM_VIEWER_EMAILS: "ceo@x.test" } as Env;
    expect(isPlatformViewer(both, "ceo@x.test")).toBe(false);
  });

  it("strangers and an unset list get nothing", () => {
    expect(isPlatformViewer(env, "x@y.test")).toBe(false);
    expect(isPlatformViewer({} as Env, "cto@x.test")).toBe(false);
  });
});
