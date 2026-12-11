"use client";

import { useSyncExternalStore } from "react";

/**
 * The current pathname, read from `window.location` instead of Next's
 * `usePathname()`. `usePathname()` on the dynamic /chat/[id] route is request
 * data, which turns the route into a PPR "resume" — not supported by the
 * Cloudflare adapter yet (the Worker served the shell and the boundary never
 * finished: React error #419). Reading it client-side keeps the whole chat
 * route static, so it renders identically on Node, Vercel and Workers.
 */

const EVENT = "chat:navigate";

function subscribe(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

/** `null` on the server and during hydration. */
export function useClientPathname(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => window.location.pathname,
    () => null,
  );
}

/** Change the URL without a server round trip, and notify subscribers. */
export function navigate(url: string, mode: "push" | "replace" = "push") {
  if (mode === "push") window.history.pushState(null, "", url);
  else window.history.replaceState(null, "", url);
  window.dispatchEvent(new Event(EVENT));
}
