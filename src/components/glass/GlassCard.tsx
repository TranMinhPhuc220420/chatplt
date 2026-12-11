import type { ReactNode } from "react";
import { GlassCard as KitGlassCard } from "@/components/liquid-glass/glass-card";
import { cn } from "@/lib/cn";

interface GlassCardProps {
  icon?: ReactNode;
  eyebrow?: string;
  title: string;
  children: ReactNode;
  className?: string;
}

/**
 * Feature card on Liquid Glass UI's frosted card. Fills its grid cell. Text
 * colour follows the tone the glass settles on, so it is never forced here.
 */
export function GlassCard({ icon, eyebrow, title, children, className }: GlassCardProps) {
  return (
    <KitGlassCard className={cn("h-full w-full", className)}>
      <article className="flex h-full flex-col gap-4 p-8">
        {icon && (
          <div className="flex size-12 items-center justify-center rounded-2xl bg-current/10 text-2xl">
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
    </KitGlassCard>
  );
}
