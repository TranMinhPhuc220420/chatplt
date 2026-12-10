"use client";

import { motion, type HTMLMotionProps } from "motion/react";
import { springSoft } from "@/lib/motion";

interface RevealProps extends HTMLMotionProps<"div"> {
  delay?: number;
  /**
   * Fade in as well as move. Set to false when the children contain a glass
   * surface: an animating opacity on an ancestor breaks backdrop sampling.
   */
  fade?: boolean;
}

/** Spring-in on first scroll into view. MotionConfig reducedMotion="user" disables the movement. */
export function Reveal({ delay = 0, fade = true, children, ...rest }: RevealProps) {
  return (
    <motion.div
      // No scale for glass: liquid-glass-react sizes its layers with
      // getBoundingClientRect, which a scaled ancestor would distort.
      initial={fade ? { opacity: 0, y: 32 } : { y: 64 }}
      whileInView={fade ? { opacity: 1, y: 0 } : { y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ ...springSoft, delay }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}
