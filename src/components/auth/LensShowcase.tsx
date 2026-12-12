"use client";

import { motion, useMotionValue, useSpring } from "motion/react";
import { useEffect, useRef, type PointerEvent } from "react";
import { GlassCard } from "@/components/liquid-glass/glass-card";
import { followGlass } from "@/components/liquid-glass/glass-layer";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import type { Dictionary } from "@/i18n/dictionaries/en";

const LENS = 190;
// A dome: the middle magnifies what is behind it, the rim bends and splits colour.
const LENS_OPTICS = {
  bendMode: "bezel",
  bendDepth: 1,
  zoom: 1.2,
  refraction: 1.1,
  dispersion: 0.45,
  rimShine: 0.9,
  shadow: 0,
} as const;
const SPRING = { stiffness: 170, damping: 22, mass: 0.7 };

/**
 * The sign-in page's left half: big type under a clear glass lens that follows
 * the pointer and magnifies whatever it passes over. The type stays still and
 * only the lens moves, so the glass never has to re-read the page (no `live`).
 */
export function LensShowcase({ dict }: { dict: Dictionary["auth"]["showcase"] }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();

  // The lens rests over the headline; its spring chases the pointer.
  const rest = useRef({ x: 0, y: 0 });
  const targetX = useMotionValue(0);
  const targetY = useMotionValue(0);
  const x = useSpring(targetX, SPRING);
  const y = useSpring(targetY, SPRING);

  useEffect(() => {
    const stage = stageRef.current;
    const headline = stage?.querySelector<HTMLElement>("[data-lens-rest]");
    if (!stage || !headline) return;
    const place = () => {
      const s = stage.getBoundingClientRect();
      const h = headline.getBoundingClientRect();
      // Over the end of the middle line, where the type is biggest.
      rest.current = { x: h.left - s.left + h.width * 0.62 - LENS / 2, y: h.top - s.top + h.height * 0.5 - LENS / 2 };
      targetX.set(rest.current.x);
      targetY.set(rest.current.y);
      x.jump(rest.current.x);
      y.jump(rest.current.y);
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [targetX, targetY, x, y]);

  // Tell the glass to track the lens while its spring moves it (it stops once still).
  useEffect(() => {
    const follow = () => lensRef.current && followGlass(lensRef.current);
    const offX = x.on("animationStart", follow);
    const offY = y.on("animationStart", follow);
    return () => {
      offX();
      offY();
    };
  }, [x, y]);

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (reduced || event.pointerType === "touch") return;
    const box = event.currentTarget.getBoundingClientRect();
    targetX.set(event.clientX - box.left - LENS / 2);
    targetY.set(event.clientY - box.top - LENS / 2);
  };

  const onPointerLeave = () => {
    targetX.set(rest.current.x);
    targetY.set(rest.current.y);
  };

  return (
    <div
      ref={stageRef}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className="relative flex h-full flex-col justify-center overflow-hidden px-12 py-24 xl:px-20"
    >
      <p className="mb-6 w-fit rounded-full border border-white/20 bg-[#07070c]/60 px-3 py-1.5 text-fine font-semibold tracking-[0.2em] text-white/80 uppercase">
        {dict.eyebrow}
      </p>
      <h2 className="auth-headline text-[clamp(3rem,5.4vw,5.75rem)] leading-[1.04] font-semibold tracking-[-0.02em] text-white">
        {dict.headline.map((line, i) => (
          <span
            key={line}
            data-lens-rest={i === 1 ? "" : undefined}
            className="animate-rise-text block w-fit"
            style={{ animationDuration: `${1 + i * 0.2}s` }}
          >
            {line}
          </span>
        ))}
      </h2>
      <p className="mt-8 max-w-[460px] text-lede text-white/75">{dict.body}</p>
      <ul className="mt-10 flex flex-wrap gap-3">
        {dict.points.map((point) => (
          <li
            key={point}
            className="flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-[14px] text-white/90"
          >
            <span aria-hidden className="size-1.5 rounded-full bg-[#00d4c8]" />
            {point}
          </li>
        ))}
      </ul>

      <motion.div
        ref={lensRef}
        aria-hidden
        style={{ x, y, width: LENS, height: LENS }}
        className="pointer-events-none absolute top-0 left-0 will-change-transform"
      >
        <GlassCard blur={0} tint={0.04} optics={LENS_OPTICS} className="size-full rounded-full" />
      </motion.div>
    </div>
  );
}
