"use client";

import { useEffect } from "react";
import { getGlassEngine } from "@/components/liquid-glass/engine";

/** Longest the first load waits for the glass (WebGL2 context, shader, first picture of the page). */
const FIRST_FRAME_MS = 1500;
/** Once any glass has drawn, the engine runs: the controls left get at least this long to follow. */
const AFTER_FIRST_MS = 500;

const GATE = "data-glass-gate";
const SHOWN = "data-glass-shown";
/** Glass controls (buttons, links). Glass surfaces with content (cards) are never hidden. */
const CONTROL = ':is(button, a, [role="button"])[data-glass-host]';

/** Room around the viewport, so a control that is sliding in (the nav drops from y −80) counts as on screen. */
const SLIDE_IN_PX = 96;

function isOnScreen(el: Element) {
  if (el.closest("[inert]")) return false;
  const r = el.getBoundingClientRect();
  const m = SLIDE_IN_PX;
  return r.width > 0 && r.height > 0 && r.right > -m && r.bottom > -m && r.left < innerWidth + m && r.top < innerHeight + m;
}

/**
 * Keeps Liquid Glass controls from flashing the kit's CSS fallback (a white pill
 * with a border) while the glass engine starts on first load. While
 * <body data-glass-gate> is set, globals.css hides every glass control; each one
 * is marked `data-glass-shown` (and materialises) as soon as its first WebGL frame
 * is drawn. The gate is lifted once every control on screen has drawn, or after
 * FIRST_FRAME_MS (what is left then shows its CSS look); without WebGL2 at once.
 *
 * Only the first load is gated. Afterwards the engine is warm, and a control that
 * mounts later (the stop button, a drawer, a dialog) must be usable right away:
 * it shows at once and cross-fades into glass (globals.css).
 *
 * Opacity sits on the control itself, never on an ancestor: the kit leaves
 * transparent elements out of its picture of the page, so hiding an ancestor
 * would leave the glass nothing to bend.
 */
export function GlassGate() {
  useEffect(() => {
    const root = document.body;
    if (!root.hasAttribute(GATE)) return;

    let done = false;
    const show = (el: Element) => {
      if (!el.hasAttribute(SHOWN)) el.setAttribute(SHOWN, "");
    };
    const lift = () => {
      if (done) return;
      done = true;
      observer.disconnect();
      window.clearTimeout(timer);
      // Controls still waiting fade in with their CSS look rather than popping.
      root.querySelectorAll(CONTROL).forEach((el) => isOnScreen(el) && show(el));
      root.removeAttribute(GATE);
    };
    let started = false;
    const check = () => {
      if (done) return;
      root.querySelectorAll(`${CONTROL}[data-glass-ready]`).forEach(show);
      // The first frame can be one long task that outlasts FIRST_FRAME_MS (a slow GPU, a
      // software one): the deadline then passes before the controls drawn right after it.
      // Any glass that has drawn (a card too) says the engine runs.
      if (!started && root.querySelector("[data-glass-host][data-glass-ready]")) {
        started = true;
        window.clearTimeout(timer);
        timer = window.setTimeout(lift, Math.max(AFTER_FIRST_MS, deadline - performance.now()));
      }
      const waiting = Array.from(root.querySelectorAll(`${CONTROL}:not([${SHOWN}])`)).some(isOnScreen);
      if (!waiting) lift();
    };

    const observer = new MutationObserver(check);
    if (!getGlassEngine()) {
      // No WebGL2: the CSS look is final.
      root.removeAttribute(GATE);
      return;
    }
    observer.observe(root, { subtree: true, attributes: true, attributeFilter: ["data-glass-ready"] });
    const deadline = performance.now() + FIRST_FRAME_MS;
    let timer = window.setTimeout(lift, FIRST_FRAME_MS);
    check();

    return () => {
      done = true;
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, []);

  return null;
}
