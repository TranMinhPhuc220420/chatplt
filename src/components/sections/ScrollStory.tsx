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
import type { Dictionary } from "@/i18n/dictionaries/en";

/** Stage background per chapter (copy comes from the dictionary). */
const STAGE_GRADIENTS = [
  "radial-gradient(circle at 20% 25%, #6e5bff 0%, transparent 45%), radial-gradient(circle at 80% 70%, #00c2ff 0%, transparent 50%), linear-gradient(135deg, #1b1446, #0a2a5c)",
  "radial-gradient(circle at 75% 20%, #ff4f8b 0%, transparent 45%), radial-gradient(circle at 25% 80%, #ffb200 0%, transparent 50%), linear-gradient(135deg, #4a0f2e, #5c2a00)",
  "radial-gradient(circle at 30% 30%, #00e0a4 0%, transparent 45%), radial-gradient(circle at 70% 75%, #3d7bff 0%, transparent 50%), linear-gradient(135deg, #003b33, #0b1f4d)",
];

type StoryDict = Dictionary["story"];
type Chapter = StoryDict["chapters"][number] & { gradient: string };

interface ChapterProps {
  progress: MotionValue<number>;
  index: number;
  count: number;
  chapter: Chapter;
}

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

function useChapterStyle(progress: MotionValue<number>, i: number, count: number) {
  const k = chapterKeyframes(i, count);
  const opacity = useTransform(progress, k.input, k.opacity);
  const y = useTransform(progress, k.input, k.y);
  return { opacity, y };
}

function ChapterText({ progress, index, count, chapter }: ChapterProps) {
  const style = useChapterStyle(progress, index, count);
  return (
    <motion.div style={style} className="absolute inset-0 flex flex-col justify-center">
      <p className="mb-4 text-lede font-semibold text-accent-ink">
        0{index + 1} — {chapter.label}
      </p>
      <h3 className="text-headline">{chapter.title}</h3>
      <p className="mt-6 max-w-[440px] text-lede text-ink-secondary">{chapter.body}</p>
    </motion.div>
  );
}

function StageLayer({ progress, index, count, chapter }: ChapterProps) {
  const { opacity } = useChapterStyle(progress, index, count);
  return (
    <motion.div
      style={{ opacity, background: chapter.gradient }}
      className="absolute inset-0"
    />
  );
}

function LensLabel({ progress, index, count, chapter, step }: ChapterProps & { step: string }) {
  const style = useChapterStyle(progress, index, count);
  return (
    <motion.div style={style} className="absolute inset-0 flex flex-col items-center justify-center">
      <span className="text-fine font-semibold tracking-widest uppercase opacity-80">
        {step} 0{index + 1}
      </span>
      <span className="mt-1 text-[40px] leading-none font-semibold tracking-tight">
        {chapter.label}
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

function StickyStory({ chapters, step }: { chapters: Chapter[]; step: string }) {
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
            {chapters.map((c, i) => (
              <ChapterText
                key={c.label}
                progress={scrollYProgress}
                index={i}
                count={chapters.length}
                chapter={c}
              />
            ))}
          </div>

          <div
            ref={stageRef}
            className="relative mx-auto aspect-square w-full max-w-[min(520px,50svh)] overflow-hidden rounded-stage bg-night md:max-w-[min(560px,70svh)]"
          >
            {chapters.map((c, i) => (
              <StageLayer
                key={c.label}
                progress={scrollYProgress}
                index={i}
                count={chapters.length}
                chapter={c}
              />
            ))}
            <StagePattern rotate={patternRotate} scale={patternScale} />

            <motion.div
              style={{ y: lensY }}
              className="absolute inset-0 flex items-center justify-center"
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
                  {chapters.map((c, i) => (
                    <LensLabel
                      key={c.label}
                      progress={scrollYProgress}
                      index={i}
                      count={chapters.length}
                      chapter={c}
                      step={step}
                    />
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
function StaticStory({ chapters, step }: { chapters: Chapter[]; step: string }) {
  return (
    <div className="mx-auto flex max-w-apple flex-col gap-24 px-6 pb-32">
      {chapters.map((c, i) => (
        <div key={c.label} className="grid items-center gap-8 md:grid-cols-2">
          <div>
            <p className="mb-4 text-lede font-semibold text-accent-ink">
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
                  {step} 0{i + 1}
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

export function ScrollStory({ dict }: { dict: StoryDict }) {
  const reduceMotion = usePrefersReducedMotion();
  const chapters: Chapter[] = dict.chapters.map((c, i) => ({
    ...c,
    gradient: STAGE_GRADIENTS[i % STAGE_GRADIENTS.length],
  }));

  return (
    <section id="story" data-nav-theme="light" className="bg-canvas-alt text-ink">
      <Reveal className="mx-auto max-w-apple px-6 pt-32 pb-8 text-center md:pb-0">
        <p className="mb-4 text-lede font-semibold text-ink-secondary">{dict.eyebrow}</p>
        <h2 className="text-headline">
          {dict.title[0]}
          <br />
          {dict.title[1]}
        </h2>
      </Reveal>
      {reduceMotion ? (
        <StaticStory chapters={chapters} step={dict.step} />
      ) : (
        <StickyStory chapters={chapters} step={dict.step} />
      )}
    </section>
  );
}
