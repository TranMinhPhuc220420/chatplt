"use client";

import { useEffect, useState, type RefObject } from "react";
import { getGlassEngine } from "@/components/liquid-glass/engine";

/** Longest the shell waits for the first glass frame before it shows the CSS look instead. */
const BOOT_TIMEOUT_MS = 1500;

const HOST = "[data-glass-host]";
const SHOWN = "data-glass-shown";

function isOnScreen(el: Element) {
  if (el.closest("[inert]")) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight;
}

/**
 * Hides Liquid Glass hosts under `rootRef` until each one has drawn its first WebGL
 * frame, so the page never flashes the kit's CSS fallback (white pill, border, blur)
 * before the glass takes over. A host that has drawn gets `data-glass-shown` and fades
 * in (see globals.css). The boot ends once every host on screen has drawn, or after
 * BOOT_TIMEOUT_MS; whatever is still waiting is then shown with its CSS look. Without
 * WebGL2 the CSS look is final, so nothing is held back.
 *
 * Only the first load is gated: once the engine is warm, glass mounted later draws
 * within a frame or two.
 *
 * @param enabled Start once the shell's content is rendered (it waits for the URL and
 *   history on the client), so the boot cannot end before that content's glass exists.
 * @returns Whether the boot is still running; put `data-glass-boot` on the root while it is.
 */
export function useGlassBoot(rootRef: RefObject<HTMLElement | null>, enabled: boolean) {
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !enabled || !booting) return;

    let done = false;
    const show = (el: Element) => {
      if (!el.hasAttribute(SHOWN)) el.setAttribute(SHOWN, "");
    };
    const finish = () => {
      if (done) return;
      done = true;
      observer.disconnect();
      window.clearTimeout(timer);
      root.querySelectorAll(HOST).forEach(show);
      setBooting(false);
    };
    const check = () => {
      root.querySelectorAll(`${HOST}[data-glass-ready]`).forEach(show);
      const waiting = Array.from(root.querySelectorAll(`${HOST}:not([${SHOWN}])`)).some(isOnScreen);
      if (!waiting) finish();
    };

    const hasGlass = getGlassEngine() !== null;
    const observer = new MutationObserver(check);
    // No WebGL2: the CSS look is final, so show it right away (async: no setState in the effect body).
    const timer = window.setTimeout(finish, hasGlass ? BOOT_TIMEOUT_MS : 0);
    if (hasGlass) {
      observer.observe(root, { subtree: true, attributes: true, attributeFilter: ["data-glass-ready"] });
      // Hosts that drew before this effect ran.
      queueMicrotask(() => !done && check());
    }

    return () => {
      done = true;
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [rootRef, enabled, booting]);

  return booting;
}
