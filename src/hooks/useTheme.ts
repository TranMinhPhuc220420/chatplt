"use client";

import { useCallback, useSyncExternalStore } from "react";
import { THEME_STORAGE_KEY, type ResolvedTheme, type ThemePreference } from "@/lib/theme";
import { useMediaQuery } from "./useMediaQuery";

const EVENT = "themechange";

function read(): ThemePreference {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY);
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    // Storage can be blocked (privacy mode, sandboxed iframes).
    return "system";
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  // Keep tabs in sync.
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function apply(preference: ThemePreference) {
  try {
    if (preference === "system") localStorage.removeItem(THEME_STORAGE_KEY);
    else localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Not persisted, but still applied for this page view.
  }
  const root = document.documentElement;
  if (preference === "system") delete root.dataset.theme;
  else root.dataset.theme = preference;
  window.dispatchEvent(new Event(EVENT));
}

/** The user's stored preference ("system" on the server and during hydration). */
export function useThemePreference(): [ThemePreference, (next: ThemePreference) => void] {
  const preference = useSyncExternalStore(subscribe, read, () => "system" as const);
  const setPreference = useCallback((next: ThemePreference) => apply(next), []);
  return [preference, setPreference];
}

/** The theme actually shown: the preference, or the OS setting for "system". */
export function useResolvedTheme(): ResolvedTheme {
  const [preference] = useThemePreference();
  const osDark = useMediaQuery("(prefers-color-scheme: dark)");
  if (preference === "system") return osDark ? "dark" : "light";
  return preference;
}
