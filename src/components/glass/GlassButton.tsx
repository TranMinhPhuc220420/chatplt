import type { ReactNode } from "react";
import { GlassButton as KitGlassButton } from "@/components/liquid-glass/glass-button";
import { cn } from "@/lib/cn";

interface GlassButtonProps {
  href: string;
  children: ReactNode;
  /** "primary": accent-tinted glass. "secondary": clear glass that bends the backdrop. */
  variant?: "primary" | "secondary";
  /** Kit heights: md 40px, lg 48px. */
  size?: "md" | "lg";
  className?: string;
}

/**
 * Call-to-action link on Liquid Glass UI. `asChild` keeps a real <a>, so link
 * semantics, keyboard focus and middle-click all behave as usual.
 */
export function GlassButton({
  href,
  children,
  variant = "primary",
  size = "lg",
  className,
}: GlassButtonProps) {
  const primary = variant === "primary";
  return (
    <KitGlassButton
      asChild
      size={size}
      material={primary ? "tinted" : "clear"}
      className={cn(primary && "bg-accent text-white", className)}
    >
      <a href={href}>{children}</a>
    </KitGlassButton>
  );
}
