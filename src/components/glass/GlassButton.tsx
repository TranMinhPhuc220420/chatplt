"use client";

import type { ReactNode, RefObject } from "react";
import { cn } from "@/lib/cn";
import { GlassSurface } from "./GlassSurface";

interface GlassButtonProps {
  href: string;
  children: ReactNode;
  /** "primary" adds an accent tint, "secondary" is clear glass. */
  variant?: "primary" | "secondary";
  size?: "md" | "lg";
  className?: string;
  /** Let the button react to the mouse anywhere inside this element. */
  mouseContainer?: RefObject<HTMLElement | null> | null;
}

/**
 * Call-to-action rendered as a real <a> inside a liquid glass pill, so it
 * keeps link semantics, keyboard focus and middle-click behaviour.
 */
export function GlassButton({
  href,
  children,
  variant = "primary",
  size = "lg",
  className,
  mouseContainer,
}: GlassButtonProps) {
  return (
    <GlassSurface
      className={cn("inline-block", className)}
      tintClassName={variant === "primary" ? "bg-accent/60" : undefined}
      cornerRadius={999}
      displacementScale={64}
      blurAmount={0.1}
      saturation={130}
      aberrationIntensity={2}
      elasticity={0.3}
      interactive
      mouseContainer={mouseContainer}
    >
      <a
        href={href}
        className={cn(
          "flex items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap",
          size === "lg" ? "px-8 py-4 text-[17px]" : "px-6 py-2 text-[15px]",
        )}
      >
        {children}
      </a>
    </GlassSurface>
  );
}
