import { cn } from "@/lib/cn";

interface MeshBackdropProps {
  className?: string;
  /** "vivid" for the hero, "night" for darker sections. */
  variant?: "vivid" | "night";
}

/**
 * Pure-CSS gradient mesh with a few crisp shapes. Glass needs colorful,
 * detailed content behind it, otherwise refraction is invisible: the soft
 * blobs give color, the stripes/rings/dots give edges that visibly bend.
 */
export function MeshBackdrop({ className, variant = "vivid" }: MeshBackdropProps) {
  const vivid = variant === "vivid";

  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      {/* Soft color blobs */}
      <div
        className={cn(
          "animate-drift-a absolute -top-1/4 -left-1/4 size-[80vmax] rounded-full blur-3xl",
          vivid ? "opacity-90" : "opacity-50",
        )}
        style={{ background: "radial-gradient(circle at center, #5b5bff 0%, transparent 60%)" }}
      />
      <div
        className={cn(
          "animate-drift-b absolute -right-1/4 -bottom-1/3 size-[75vmax] rounded-full blur-3xl",
          vivid ? "opacity-90" : "opacity-50",
        )}
        style={{ background: "radial-gradient(circle at center, #ff3d7f 0%, transparent 60%)" }}
      />
      <div
        className="animate-drift-a absolute top-1/4 right-1/4 size-[45vmax] rounded-full opacity-80 blur-3xl"
        style={{ background: "radial-gradient(circle at center, #ffb800 0%, transparent 60%)" }}
      />
      <div
        className="animate-drift-b absolute bottom-0 left-1/5 size-[40vmax] rounded-full opacity-70 blur-3xl"
        style={{ background: "radial-gradient(circle at center, #00d4c8 0%, transparent 60%)" }}
      />

      {/* Crisp shapes: these are what makes the refraction readable */}
      <div
        className="animate-spin-slow absolute top-[12%] left-[8%] size-56 rounded-full opacity-60"
        style={{
          background:
            "repeating-linear-gradient(45deg, rgb(255 255 255 / 0.9) 0 6px, transparent 6px 18px)",
        }}
      />
      <div className="absolute right-[10%] bottom-[14%] size-72 rounded-full border-[10px] border-white/50" />
      <div className="absolute right-[22%] bottom-[26%] size-40 rounded-full border-[6px] border-white/40" />
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage: "radial-gradient(rgb(255 255 255 / 0.55) 1px, transparent 1.5px)",
          backgroundSize: "24px 24px",
          maskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
        }}
      />
    </div>
  );
}
