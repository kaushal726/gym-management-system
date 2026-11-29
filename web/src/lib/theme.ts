/* Light or dark. "system" follows the phone; the person can pin one. The page always carries the resolved choice as
 * data-theme on <html>, and a small script in index.html sets it before the first paint so there is no flash. */
import { useEffect, useState } from "react";

export type ThemePref = "system" | "light" | "dark";
export type Theme = "light" | "dark";

export const THEME_KEY = "gd_theme";
export const THEME_PREFS: readonly ThemePref[] = ["system", "light", "dark"];

const DARK_QUERY = "(prefers-color-scheme: dark)";

export function readThemePref(): ThemePref {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    return stored === "light" || stored === "dark" ? stored : "system";
  } catch {
    return "system";
  }
}

export function resolveTheme(pref: ThemePref): Theme {
  if (pref !== "system") return pref;
  return window.matchMedia(DARK_QUERY).matches ? "dark" : "light";
}

export function applyTheme(pref: ThemePref): void {
  document.documentElement.dataset.theme = resolveTheme(pref);
}

export function saveThemePref(pref: ThemePref): void {
  try {
    if (pref === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, pref);
  } catch {
    /* Storage blocked: the choice lasts until the page closes. */
  }
  applyTheme(pref);
}

/** Applies the saved choice, and follows the phone's setting while the choice is "system". Call once at start. */
export function startTheme(): void {
  applyTheme(readThemePref());
  window.matchMedia(DARK_QUERY).addEventListener("change", () => {
    if (readThemePref() === "system") applyTheme("system");
  });
}

/** The saved choice and a setter, for the picker. */
export function useThemePref(): [ThemePref, (pref: ThemePref) => void] {
  const [pref, setPref] = useState<ThemePref>(readThemePref);
  useEffect(() => setPref(readThemePref()), []);
  return [
    pref,
    (next) => {
      saveThemePref(next);
      setPref(next);
    },
  ];
}
