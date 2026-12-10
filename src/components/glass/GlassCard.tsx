"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { GlassSurface, type GlassSurfaceProps } from "./GlassSurface";

interface GlassCardProps extends Pick<GlassSurfaceProps, "tone" | "mode" | "displacementScale"> {
  icon?: ReactNode;
  eyebrow?: string;
  title: string;
  children: ReactNode;
  className?: string;
}

/** Feature card on a liquid glass surface. Fills its grid cell. */
export function GlassCard({
  icon,
  eyebrow,
  title,
  children,
  className,
  tone = "dark",
  mode = "standard",
  displacementScale = 48,
}: GlassCardProps) {
  return (
    <GlassSurface
      className={cn("h-full w-full", className)}
      tone={tone}
      mode={mode}
      cornerRadius={28}
      displacementScale={displacementScale}
      blurAmount={0.25}
      saturation={150}
      aberrationIntensity={1.5}
      // Big surfaces look odd when they stretch, keep them almost rigid.
      elasticity={0.04}
      // Many large refracting cards are expensive on phones: CSS glass there.
      liquid="desktop"
    >
      <article className="flex h-full flex-col gap-4 p-8">
        {icon && (
          <div className="flex size-12 items-center justify-center rounded-2xl bg-white/15 text-2xl">
            {icon}
          </div>
        )}
        <div className="mt-auto flex flex-col gap-2">
          {eyebrow && (
            <p className="text-fine font-semibold tracking-wide uppercase opacity-70">{eyebrow}</p>
          )}
          <h3 className="text-title">{title}</h3>
          <p className="text-body opacity-80">{children}</p>
        </div>
      </article>
    </GlassSurface>
  );
}
