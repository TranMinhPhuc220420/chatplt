"use client";

import { motion, type HTMLMotionProps } from "motion/react";
import { useRef } from "react";
import { followGlass } from "@/components/liquid-glass/glass-layer";
import { springSoft } from "@/lib/motion";

interface RevealProps extends HTMLMotionProps<"div"> {
  delay?: number;
  /** Fade in as well as move. */
  fade?: boolean;
}

/** Spring-in on first scroll into view. MotionConfig reducedMotion="user" disables the movement. */
export function Reveal({ delay = 0, fade = true, children, onAnimationStart, ...rest }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <motion.div
      ref={ref}
      initial={fade ? { opacity: 0, y: 32 } : { y: 64 }}
      whileInView={fade ? { opacity: 1, y: 0 } : { y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ ...springSoft, delay }}
      onAnimationStart={(definition) => {
        // Glass inside is drawn on its own canvas from a measured box: keep
        // measuring while the spring moves it (stops on its own at rest).
        if (ref.current) followGlass(ref.current);
        onAnimationStart?.(definition);
      }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}
