"use client";

import { motion } from "motion/react";
import { useRef } from "react";
import { GlassButton } from "@/components/glass/GlassButton";
import { MeshBackdrop } from "@/components/visuals/MeshBackdrop";
import { springSoft } from "@/lib/motion";

const HEADLINE = ["Built with code.", "Polished like glass."];

export function Hero() {
  // The CTAs react to the cursor anywhere in the hero, not only on hover.
  const sectionRef = useRef<HTMLElement>(null);

  return (
    <section
      id="top"
      ref={sectionRef}
      data-nav-theme="dark"
      className="relative isolate flex min-h-[100svh] items-center justify-center overflow-hidden bg-[#07070c] text-white"
    >
      <MeshBackdrop />

      <div className="relative mx-auto flex max-w-apple flex-col items-center px-6 pt-32 pb-24 text-center">
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springSoft, delay: 0.1 }}
          className="mb-6 text-lede font-semibold text-white/80"
        >
          Hi, I&apos;m Your Name.
        </motion.p>

        <h1 className="text-hero">
          {HEADLINE.map((line, i) => (
            <motion.span
              key={line}
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...springSoft, delay: 0.2 + i * 0.12 }}
              className="block"
            >
              {line}
            </motion.span>
          ))}
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springSoft, delay: 0.5 }}
          className="mt-8 max-w-[640px] text-lede text-white/80"
        >
          Full-stack developer crafting fast web apps with Python, MERN, Google Cloud and AI from
          Gemini, OpenAI and Claude.
        </motion.p>

        {/* Transform only, no opacity: these wrap glass surfaces. */}
        <motion.div
          initial={{ y: 48 }}
          animate={{ y: 0 }}
          transition={{ ...springSoft, delay: 0.65 }}
          className="mt-12 flex flex-wrap items-center justify-center gap-4"
        >
          <GlassButton href="#work" variant="primary" mouseContainer={sectionRef}>
            View my work
          </GlassButton>
          <GlassButton href="#contact" variant="secondary" mouseContainer={sectionRef}>
            Get in touch
            <span aria-hidden>→</span>
          </GlassButton>
        </motion.div>
      </div>

      {/* Scroll hint */}
      <motion.div
        aria-hidden
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2, duration: 0.8 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 text-fine tracking-wide text-white/60 uppercase"
      >
        Scroll
      </motion.div>
    </section>
  );
}
