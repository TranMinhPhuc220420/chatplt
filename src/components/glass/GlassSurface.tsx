"use client";

import dynamic from "next/dynamic";
import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { useLiquidGlassSupport } from "@/hooks/useLiquidGlassSupport";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { cn } from "@/lib/cn";

/*
 * liquid-glass-react reads `navigator` during render, so it must never be
 * rendered (or even imported) on the server.
 */
const LiquidGlass = dynamic(() => import("liquid-glass-react"), { ssr: false });

const noop = () => {};

/** Large screens with a mouse: where many liquid surfaces are affordable. */
const DESKTOP_QUERY = "(min-width: 768px) and (pointer: fine)";

export type GlassMode = "standard" | "polar" | "prominent" | "shader";

export interface GlassSurfaceProps {
  children: ReactNode;
  /** Classes for the outer layout box (sizing, positioning). */
  className?: string;
  /** Tint applied to the surface in both liquid and fallback mode (e.g. "bg-accent/70"). */
  tintClassName?: string;
  /** "dark": white text, for colorful/dark backdrops. "light": ink text, for light backdrops. */
  tone?: "dark" | "light";
  /** Border radius in px. 999 = pill. */
  cornerRadius?: number;
  /** Edge refraction strength (liquid-glass-react default: 70). */
  displacementScale?: number;
  /** Frost multiplier: blur px = 4 + blurAmount * 32 (default: 0.0625). */
  blurAmount?: number;
  /** Backdrop saturation in % (default: 140). */
  saturation?: number;
  /** Chromatic aberration at the edges (default: 2). */
  aberrationIntensity?: number;
  /** Cursor-follow "liquid" stretch, 0 = rigid (default: 0.15). Forced to 0 with reduced motion. */
  elasticity?: number;
  /** Displacement map: "standard" | "polar" | "prominent" | "shader". */
  mode?: GlassMode;
  /** Darker tint + stronger shadow for bright backdrops. */
  overLight?: boolean;
  /** Enables the library's hover/press highlight layers. The actual action lives on the child link/button. */
  interactive?: boolean;
  /** Element whose mouse movement drives the elastic effect (defaults to the glass itself). */
  mouseContainer?: RefObject<HTMLElement | null> | null;
  /**
   * "always": liquid glass wherever supported.
   * "desktop": CSS fallback on small/touch screens, to save GPU on phones.
   */
  liquid?: "always" | "desktop";
}

interface Size {
  w: number;
  h: number;
}

/**
 * Layout-safe wrapper around liquid-glass-react.
 *
 * The library renders several sibling layers, each positioned with
 * `top/left: 50%` + `translate(-50%, -50%)`, so it cannot sit in normal flow.
 * This component renders the content once in flow (the "ghost") to reserve
 * space and act as the CSS fallback, then overlays the LiquidGlass layers
 * absolutely centered on top of it at the exact measured size.
 *
 * - SSR / first paint / Safari / Firefox: only the ghost renders, styled with
 *   `.glass-fallback` (backdrop-filter blur + saturate).
 * - Chromium: the ghost becomes invisible + inert (keeps layout), and the
 *   liquid surface renders the interactive copy of the content.
 *
 * Note: avoid animating `opacity`/`filter` on ancestors of a glass surface.
 * Those create a new backdrop root, so the glass briefly "sees" nothing behind it.
 */
export function GlassSurface({
  children,
  className,
  tintClassName,
  tone = "dark",
  cornerRadius = 999,
  displacementScale,
  blurAmount,
  saturation,
  aberrationIntensity,
  elasticity = 0.15,
  mode = "standard",
  overLight = false,
  interactive = false,
  mouseContainer = null,
  liquid = "always",
}: GlassSurfaceProps) {
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const supported = useLiquidGlassSupport() && (liquid === "always" || isDesktop);
  const reduceMotion = useReducedMotion();
  const ghostRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size | null>(null);

  // Track the ghost's border-box size. borderBoxSize ignores CSS transforms,
  // so a scaled ancestor does not corrupt the measurement.
  useEffect(() => {
    const el = ghostRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(([entry]) => {
      const box = entry.borderBoxSize?.[0];
      const w = Math.round(box ? box.inlineSize : el.offsetWidth);
      const h = Math.round(box ? box.blockSize : el.offsetHeight);
      setSize((prev) => (prev && prev.w === w && prev.h === h ? prev : { w, h }));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const enhanced = supported && size !== null && size.w > 0 && size.h > 0;
  const textColor = tone === "dark" ? "text-white" : "text-ink";

  return (
    <div
      className={cn(
        "relative",
        // Keep the liquid layers on a composited layer. When every ancestor
        // ends up with `transform: none` (e.g. after a reveal animation),
        // Chromium paints the refracted backdrop without the rounded clip.
        enhanced && "will-change-transform",
        className,
      )}
    >
      <div
        ref={ghostRef}
        aria-hidden={enhanced || undefined}
        inert={enhanced || undefined}
        className={cn(
          "glass-content h-full w-full",
          textColor,
          enhanced ? "invisible" : cn("glass-fallback", tone === "light" && "glass-fallback--light"),
          tintClassName,
        )}
        style={{ borderRadius: cornerRadius }}
      >
        {children}
      </div>

      {enhanced && (
        <LiquidGlass
          // The library measures its size only on mount/resize: remount when
          // the content box changes so every layer stays aligned.
          key={`${size.w}x${size.h}`}
          padding="0"
          cornerRadius={cornerRadius}
          displacementScale={displacementScale}
          blurAmount={blurAmount}
          saturation={saturation}
          aberrationIntensity={aberrationIntensity}
          elasticity={reduceMotion ? 0 : elasticity}
          mode={mode}
          overLight={overLight}
          mouseContainer={mouseContainer}
          onClick={interactive ? noop : undefined}
          style={{ position: "absolute", top: "50%", left: "50%" }}
        >
          <div
            className={cn("glass-content", textColor, tintClassName)}
            style={{ width: size.w, height: size.h, borderRadius: cornerRadius }}
          >
            {children}
          </div>
        </LiquidGlass>
      )}
    </div>
  );
}
