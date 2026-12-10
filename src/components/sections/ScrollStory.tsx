"use client";

import {
  motion,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useRef } from "react";
import { GlassSurface } from "@/components/glass/GlassSurface";
import { Reveal } from "@/components/motion/Reveal";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

interface Chapter {
  label: string;
  title: string;
  body: string;
  /** Background of the stage while this chapter is active. */
  gradient: string;
}

const CHAPTERS: Chapter[] = [
  {
    label: "Design",
    title: "Start with the feeling.",
    body: "Every project begins with how it should feel in the hand: the motion, the type, the silence between elements.",
    gradient:
      "radial-gradient(circle at 20% 25%, #6e5bff 0%, transparent 45%), radial-gradient(circle at 80% 70%, #00c2ff 0%, transparent 50%), linear-gradient(135deg, #1b1446, #0a2a5c)",
  },
  {
    label: "Build",
    title: "Engineer every layer.",
    body: "Typed APIs, clean data models and components that hold up when the requirements change on a Friday.",
    gradient:
      "radial-gradient(circle at 75% 20%, #ff4f8b 0%, transparent 45%), radial-gradient(circle at 25% 80%, #ffb200 0%, transparent 50%), linear-gradient(135deg, #4a0f2e, #5c2a00)",
  },
  {
    label: "Ship",
    title: "Polish, then ship.",
    body: "Performance budgets, accessibility checks and observability, so launch day is the boring part.",
    gradient:
      "radial-gradient(circle at 30% 30%, #00e0a4 0%, transparent 45%), radial-gradient(circle at 70% 75%, #3d7bff 0%, transparent 50%), linear-gradient(135deg, #003b33, #0b1f4d)",
  },
];

const FADE = 0.06;

/** Opacity / y keyframes for chapter `i` across the 0..1 scroll progress. */
function chapterKeyframes(i: number, n: number) {
  const start = i / n;
  const end = (i + 1) / n;
  if (i === 0) {
    return { input: [0, end - FADE, end], opacity: [1, 1, 0], y: [0, 0, -40] };
  }
  if (i === n - 1) {
    return { input: [start, start + FADE, 1], opacity: [0, 1, 1], y: [40, 0, 0] };
  }
  return {
    input: [start, start + FADE, end - FADE, end],
    opacity: [0, 1, 1, 0],
    y: [40, 0, 0, -40],
  };
}

function useChapterStyle(progress: MotionValue<number>, i: number) {
  const k = chapterKeyframes(i, CHAPTERS.length);
  const opacity = useTransform(progress, k.input, k.opacity);
  const y = useTransform(progress, k.input, k.y);
  return { opacity, y };
}

function ChapterText({ progress, index }: { progress: MotionValue<number>; index: number }) {
  const chapter = CHAPTERS[index];
  const style = useChapterStyle(progress, index);
  return (
    <motion.div style={style} className="absolute inset-0 flex flex-col justify-center">
      <p className="mb-4 text-lede font-semibold text-accent">
        0{index + 1} — {chapter.label}
      </p>
      <h3 className="text-headline">{chapter.title}</h3>
      <p className="mt-6 max-w-[440px] text-lede text-ink-secondary">{chapter.body}</p>
    </motion.div>
  );
}

function StageLayer({ progress, index }: { progress: MotionValue<number>; index: number }) {
  const { opacity } = useChapterStyle(progress, index);
  return (
    <motion.div
      style={{ opacity, background: CHAPTERS[index].gradient }}
      className="absolute inset-0"
    />
  );
}

function LensLabel({ progress, index }: { progress: MotionValue<number>; index: number }) {
  const style = useChapterStyle(progress, index);
  return (
    <motion.div style={style} className="absolute inset-0 flex flex-col items-center justify-center">
      <span className="text-fine font-semibold tracking-widest uppercase opacity-80">
        Step 0{index + 1}
      </span>
      <span className="mt-1 text-[40px] leading-none font-semibold tracking-tight">
        {CHAPTERS[index].label}
      </span>
    </motion.div>
  );
}

/** Shared crisp pattern on the stage so the lens refraction is clearly visible. */
function StagePattern({ rotate, scale }: { rotate?: MotionValue<number>; scale?: MotionValue<number> }) {
  return (
    // will-change keeps this on its own compositor layer for the whole scrub.
    // Without it Chromium re-layers it whenever the transform becomes a plain
    // rotation, and the glass backdrop above renders unclipped for a frame.
    <motion.div style={{ rotate, scale }} className="absolute -inset-1/4 will-change-transform">
      <div
        className="absolute inset-0 opacity-40"
        style={{
          background:
            "repeating-conic-gradient(from 0deg at 50% 50%, rgb(255 255 255 / 0.5) 0deg 6deg, transparent 6deg 18deg)",
        }}
      />
      <div className="absolute top-1/2 left-1/2 size-[46%] -translate-1/2 rounded-full border-[14px] border-white/60" />
    </motion.div>
  );
}

function StickyStory() {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  // Only the backdrop scales/rotates; the glass itself is never scaled.
  const patternRotate = useTransform(scrollYProgress, [0, 1], [0, 120]);
  const patternScale = useTransform(scrollYProgress, [0, 0.5, 1], [1.25, 1.05, 1.15]);
  const lensY = useTransform(scrollYProgress, [0, 1], [40, -40]);

  return (
    <div ref={containerRef} className="relative h-[400vh]">
      <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden">
        <div className="mx-auto grid w-full max-w-apple-wide items-center gap-8 px-6 md:grid-cols-2 md:gap-16">
          <div className="relative h-64 md:h-96">
            {CHAPTERS.map((c, i) => (
              <ChapterText key={c.label} progress={scrollYProgress} index={i} />
            ))}
          </div>

          <div
            ref={stageRef}
            className="relative mx-auto aspect-square w-full max-w-[min(520px,50svh)] overflow-hidden rounded-stage bg-ink md:max-w-[min(560px,70svh)]"
          >
            {CHAPTERS.map((c, i) => (
              <StageLayer key={c.label} progress={scrollYProgress} index={i} />
            ))}
            <StagePattern rotate={patternRotate} scale={patternScale} />

            {/* will-change: when lensY hits 0, Motion writes `transform: none`, and
                Chromium then renders the glass backdrop unclipped for that frame. */}
            <motion.div
              style={{ y: lensY }}
              className="absolute inset-0 flex items-center justify-center will-change-transform"
            >
              <GlassSurface
                className="h-40 w-64"
                cornerRadius={40}
                displacementScale={90}
                blurAmount={0.05}
                saturation={170}
                aberrationIntensity={3}
                elasticity={0.2}
                mode="prominent"
                mouseContainer={stageRef}
              >
                <div className="relative h-full w-full">
                  {CHAPTERS.map((c, i) => (
                    <LensLabel key={c.label} progress={scrollYProgress} index={i} />
                  ))}
                </div>
              </GlassSurface>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Reduced-motion version: no sticky scrubbing, chapters simply stacked. */
function StaticStory() {
  return (
    <div className="mx-auto flex max-w-apple flex-col gap-24 px-6 pb-32">
      {CHAPTERS.map((c, i) => (
        <div key={c.label} className="grid items-center gap-8 md:grid-cols-2">
          <div>
            <p className="mb-4 text-lede font-semibold text-accent">
              0{i + 1} — {c.label}
            </p>
            <h3 className="text-headline">{c.title}</h3>
            <p className="mt-6 text-lede text-ink-secondary">{c.body}</p>
          </div>
          <div
            className="relative flex aspect-square items-center justify-center overflow-hidden rounded-stage"
            style={{ background: c.gradient }}
          >
            <StagePattern />
            <GlassSurface className="h-40 w-64" cornerRadius={40} mode="prominent" elasticity={0}>
              <div className="flex h-full flex-col items-center justify-center">
                <span className="text-fine font-semibold tracking-widest uppercase opacity-80">
                  Step 0{i + 1}
                </span>
                <span className="mt-1 text-[40px] leading-none font-semibold tracking-tight">
                  {c.label}
                </span>
              </div>
            </GlassSurface>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ScrollStory() {
  const reduceMotion = usePrefersReducedMotion();

  return (
    <section id="story" data-nav-theme="light" className="bg-canvas-alt text-ink">
      <Reveal className="mx-auto max-w-apple px-6 pt-32 pb-8 text-center md:pb-0">
        <p className="mb-4 text-lede font-semibold text-ink-secondary">How I work</p>
        <h2 className="text-headline">
          From idea to launch.
          <br />
          One fluid process.
        </h2>
      </Reveal>
      {reduceMotion ? <StaticStory /> : <StickyStory />}
    </section>
  );
}
