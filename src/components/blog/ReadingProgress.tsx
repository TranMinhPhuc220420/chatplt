"use client";

import { motion, useScroll, useSpring } from "motion/react";

/** Thin accent bar at the very top that fills as the page is read. Decorative. */
export function ReadingProgress() {
  const { scrollYProgress } = useScroll();
  // A light spring smooths wheel steps; MotionConfig reducedMotion="user" makes it instant.
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 30, mass: 0.3 });
  return (
    <motion.div
      aria-hidden
      style={{ scaleX }}
      className="fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-gradient-to-r from-accent via-[#bf5af2] to-[#ff375f]"
    />
  );
}
