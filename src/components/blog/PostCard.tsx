import { GlassCard } from "@/components/liquid-glass/glass-card";
import { CoverArt } from "@/components/visuals/CoverArt";
import { cn } from "@/lib/cn";

/** A post, already localized for display (serializable, so client lists can use it). */
export interface PostCardData {
  slug: string;
  href: string;
  category: string;
  categoryLabel: string;
  title: string;
  summary: string;
  /** ISO date, for <time dateTime>. */
  date: string;
  dateLabel: string;
  readTimeLabel: string;
  cover: string;
}

/** Category · date line, Apple Newsroom style. */
function Meta({ post, className }: { post: PostCardData; className?: string }) {
  return (
    <p className={cn("flex flex-wrap items-center gap-x-2 text-fine font-semibold uppercase", className)}>
      <span>{post.categoryLabel}</span>
      <span aria-hidden>·</span>
      <time dateTime={post.date} className="font-normal normal-case">
        {post.dateLabel}
      </time>
    </p>
  );
}

/**
 * Featured story: full-width cover with a Liquid Glass panel, like the
 * project tiles on the home page. The whole tile is one link.
 */
export function FeaturedPostCard({ post, eyebrow }: { post: PostCardData; eyebrow: string }) {
  return (
    <a
      href={post.href}
      className="group relative isolate flex min-h-[520px] flex-col justify-between gap-16 overflow-hidden rounded-stage bg-night p-4 text-white md:min-h-[600px] md:p-6"
    >
      <CoverArt cover={post.cover} hoverZoom />
      {/* In flow (not absolute), so the glass panel can never cover it on small screens. */}
      <span className="relative px-4 pt-4 text-lede font-semibold text-white/80 md:px-6 md:pt-6">{eyebrow}</span>
      <GlassCard className="w-full">
        <div className="flex flex-col gap-3 p-6 md:p-10">
          <Meta post={post} className="opacity-80" />
          <h2 className="max-w-[760px] text-title md:text-headline">{post.title}</h2>
          <p className="max-w-[620px] text-lede opacity-85">{post.summary}</p>
          <p className="mt-2 text-body opacity-70">{post.readTimeLabel}</p>
        </div>
      </GlassCard>
    </a>
  );
}

/** Grid tile: cover on top, category, headline and date below. */
export function PostCard({ post, headingLevel = 3 }: { post: PostCardData; headingLevel?: 2 | 3 }) {
  const Heading = `h${headingLevel}` as const;
  return (
    <a
      href={post.href}
      className="group flex h-full flex-col overflow-hidden rounded-card bg-canvas text-ink shadow-[0_4px_24px_rgb(0_0_0/0.06)] transition-shadow duration-500 ease-apple hover:shadow-[0_8px_40px_rgb(0_0_0/0.12)]"
    >
      <div className="relative isolate aspect-[16/10] overflow-hidden bg-night">
        <CoverArt cover={post.cover} hoverZoom />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-6">
        <Meta post={post} className="text-ink-secondary" />
        <Heading className="text-[21px] leading-snug font-semibold tracking-tight group-hover:underline group-hover:underline-offset-4">
          {post.title}
        </Heading>
        <p className="line-clamp-3 text-body text-ink-secondary">{post.summary}</p>
        <p className="mt-auto pt-2 text-fine text-ink-tertiary">{post.readTimeLabel}</p>
      </div>
    </a>
  );
}
