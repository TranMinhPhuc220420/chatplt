import { cn } from "@/lib/cn";

interface CoverArtProps {
  cover: string;
  className?: string;
  /** Scale up slightly when a parent with the `group` class is hovered. */
  hoverZoom?: boolean;
}

/** Project cover: brand gradient + crisp rings so glass on top visibly refracts. */
export function CoverArt({ cover, className, hoverZoom = false }: CoverArtProps) {
  return (
    <div
      aria-hidden
      // Only this layer scales; glass panels above it are never scaled.
      className={cn(
        "absolute inset-0",
        hoverZoom && "transition-transform duration-700 ease-apple group-hover:scale-105",
        className,
      )}
      style={{ background: cover }}
    >
      <div
        className="absolute -top-1/4 -right-1/4 size-[70%] rounded-full opacity-50"
        style={{
          background:
            "repeating-radial-gradient(circle at center, rgb(255 255 255 / 0.55) 0 3px, transparent 3px 22px)",
        }}
      />
      <div className="absolute bottom-[18%] left-[8%] size-40 rounded-full border-[10px] border-white/40" />
    </div>
  );
}
