"use client";

import type { ReactNode } from "react";
import { GlassButton, type GlassButtonProps } from "@/components/liquid-glass/glass-button";
import { cn } from "@/lib/cn";

type GlassIconButtonProps = Omit<GlassButtonProps, "children" | "size" | "icon"> & {
  /** Accessible name; also shown as the tooltip. */
  label: string;
  /** Row height: md 40px, lg 48px (a row with a GlassSelect is 48px). */
  size?: "md" | "lg";
  /** A keyboard shortcut: shown in the tooltip, announced via aria-keyshortcuts. */
  shortcut?: { label: string; aria: string };
  children: ReactNode;
};

/** Icon-only Liquid Glass button: square, labelled, the kit sizes the icon. */
export function GlassIconButton({ label, size = "md", shortcut, className, children, ...rest }: GlassIconButtonProps) {
  return (
    <GlassButton
      size={size}
      aria-label={label}
      aria-keyshortcuts={shortcut?.aria}
      title={shortcut ? `${label} (${shortcut.label})` : label}
      className={cn(size === "lg" ? "w-12" : "w-10", "!px-0", className)}
      {...rest}
    >
      {children}
    </GlassButton>
  );
}
