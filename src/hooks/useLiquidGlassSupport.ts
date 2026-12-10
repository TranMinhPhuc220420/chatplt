"use client";

import { useSyncExternalStore } from "react";

type NavigatorWithUAData = Navigator & {
  userAgentData?: { brands?: Array<{ brand: string }> };
};

// Browser capabilities never change during a session: nothing to subscribe to.
const subscribe = () => () => {};

function detect(): boolean {
  // Escape hatch for testing the fallback in Chrome: add ?glass=off to the URL.
  if (new URLSearchParams(window.location.search).get("glass") === "off") {
    return false;
  }

  const nav = navigator as NavigatorWithUAData;
  const brands = nav.userAgentData?.brands;
  if (brands?.some((b) => /Chromium|Google Chrome/i.test(b.brand))) {
    return true;
  }

  // Safari (incl. Chrome on iOS = "CriOS", which is WebKit) and Firefox only
  // partially support the SVG displacement filter, so treat them as unsupported.
  return /Chrome\/|Chromium\//.test(nav.userAgent);
}

/**
 * True when the browser can render liquid-glass-react's SVG refraction
 * (Chromium-based browsers). Always false during SSR and the first client
 * render, so server and client markup match (no hydration mismatch).
 */
export function useLiquidGlassSupport(): boolean {
  return useSyncExternalStore(subscribe, detect, () => false);
}
