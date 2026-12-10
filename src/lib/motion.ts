import type { Transition } from "motion/react";

/** Apple-like "ease" curve used on apple.com product pages. */
export const easeApple = [0.28, 0.11, 0.32, 1] as const;

/** Soft, slightly bouncy spring for entrances. */
export const springSoft: Transition = {
  type: "spring",
  stiffness: 110,
  damping: 20,
  mass: 0.9,
};

/** Snappier spring for small UI elements (buttons, nav). */
export const springSnappy: Transition = {
  type: "spring",
  stiffness: 260,
  damping: 26,
};
