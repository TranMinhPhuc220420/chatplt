"use client";

import { useMediaQuery } from "./useMediaQuery";

/** Live `prefers-reduced-motion` value (false on the server). */
export function usePrefersReducedMotion(): boolean {
  return useMediaQuery("(prefers-reduced-motion: reduce)");
}
