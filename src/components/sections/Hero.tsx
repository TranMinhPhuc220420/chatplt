"use client";

import { useRef, type CSSProperties } from "react";
import { GlassButton } from "@/components/glass/GlassButton";
import { MeshBackdrop } from "@/components/visuals/MeshBackdrop";
import { site } from "@/content/site";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { format } from "@/i18n/format";

/** Stagger helper for the CSS entrance animations. */
const delay = (seconds: number): CSSProperties => ({ animationDelay: `${seconds}s` });

interface HeroProps {
  dict: Dictionary["hero"];
  description: string;
}

export function Hero({ dict, description }: HeroProps) {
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
        <p className="animate-fade-up mb-6 text-lede font-semibold text-white/80" style={delay(0.1)}>
          {format(dict.greeting, { name: site.name })}
        </p>

        <h1 className="text-hero">
          {dict.headline.map((line, i) => (
            // Stagger via duration, not delay: every line paints on frame one.
            <span
              key={line}
              className="animate-rise-text block"
              style={{ animationDuration: `${1 + i * 0.2}s` }}
            >
              {line}
            </span>
          ))}
        </h1>

        <p className="animate-rise-text mt-8 max-w-[640px] text-lede text-white/80">
          {description}
        </p>

        {/* Transform only, no opacity: these wrap glass surfaces. */}
        <div
          className="animate-rise mt-12 flex flex-wrap items-center justify-center gap-4"
          style={delay(0.6)}
        >
          <GlassButton href="#projects" variant="primary" mouseContainer={sectionRef}>
            {dict.primaryCta}
          </GlassButton>
          <GlassButton href="#contact" variant="secondary" mouseContainer={sectionRef}>
            {dict.secondaryCta}
            <span aria-hidden>→</span>
          </GlassButton>
        </div>
      </div>

      <div
        aria-hidden
        className="animate-fade-up absolute bottom-8 left-1/2 -translate-x-1/2 text-fine tracking-wide text-white/60 uppercase"
        style={delay(1.2)}
      >
        {dict.scroll}
      </div>
    </section>
  );
}
