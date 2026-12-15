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
  tags: string[];
  /** ISO date, for <time dateTime>. */
  date: string;
  dateLabel: string;
  readTimeLabel: string;
  cover: string;
}

/** Category · date line, Apple Newsroom style. */
export function PostMetaLine({ post, className }: { post: PostCardData; className?: string }) {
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

function Tags({ tags, max, className }: { tags: string[]; max: number; className?: string }) {
  const shown = tags.slice(0, max);
  const rest = tags.length - shown.length;
  return (
    <ul className={cn("flex flex-wrap gap-1.5", className)}>
      {shown.map((tag) => (
        <li key={tag} className="rounded-full bg-current/8 px-2.5 py-1 text-fine font-medium">
          {tag}
        </li>
      ))}
      {/* Inherits the list colour: a lower opacity fell below 4.5:1 on white. */}
      {rest > 0 && <li className="px-1 py-1 text-fine">+{rest}</li>}
    </ul>
  );
}

/**
 * Featured story: a tall cover with a Liquid Glass panel, like the project
 * tiles on the home page. The whole tile is one link.
 */
export function FeaturedPostCard({ post, eyebrow }: { post: PostCardData; eyebrow: string }) {
  return (
    <a
      href={post.href}
      className="group relative isolate flex h-full min-h-[520px] flex-col justify-between gap-16 overflow-hidden rounded-stage bg-night p-4 text-white md:min-h-[620px] md:p-6"
    >
      <CoverArt cover={post.cover} hoverZoom />
      {/* In flow (not absolute), so the glass panel can never cover it on small screens. */}
      <span className="relative flex items-center gap-2 px-4 pt-4 text-body font-semibold text-white/85 md:px-6 md:pt-6">
        <span className="size-2 animate-pulse rounded-full bg-accent-on-dark" aria-hidden />
        {eyebrow}
      </span>
      <GlassCard className="w-full">
        <div className="flex flex-col gap-3 p-6 md:p-10">
          <PostMetaLine post={post} className="opacity-80" />
          <h2 className="max-w-[760px] text-title md:text-headline">{post.title}</h2>
          <p className="max-w-[620px] text-lede opacity-85">{post.summary}</p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
            <Tags tags={post.tags} max={4} />
            <span className="text-body font-medium whitespace-nowrap group-hover:underline">
              {post.readTimeLabel} <span aria-hidden>→</span>
            </span>
          </div>
        </div>
      </GlassCard>
    </a>
  );
}

/** Secondary story in the hero bento: cover on top, text below, on a dark stage. */
export function CompactPostCard({ post }: { post: PostCardData }) {
  return (
    <a
      href={post.href}
      className="group flex h-full flex-col overflow-hidden rounded-card bg-[#16161d]/90 text-white ring-1 ring-white/10 backdrop-blur-xl transition-colors duration-500 ease-apple hover:bg-[#1f1f28]/90"
    >
      <div className="relative isolate aspect-[16/7] overflow-hidden bg-night">
        <CoverArt cover={post.cover} hoverZoom />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5 md:p-6">
        <PostMetaLine post={post} className="text-white/60" />
        <h3 className="text-[19px] leading-snug font-semibold tracking-tight group-hover:underline group-hover:underline-offset-4">
          {post.title}
        </h3>
        <p className="mt-auto pt-1 text-fine text-white/50">{post.readTimeLabel}</p>
      </div>
    </a>
  );
}

/** Grid tile: cover on top, category, headline, summary, tags and reading time below. */
export function PostCard({ post, headingLevel = 3 }: { post: PostCardData; headingLevel?: 2 | 3 }) {
  const Heading = `h${headingLevel}` as const;
  return (
    <a
      href={post.href}
      className="group flex h-full flex-col overflow-hidden rounded-card bg-canvas text-ink shadow-[0_4px_24px_rgb(0_0_0/0.06)] transition duration-500 ease-apple hover:-translate-y-1 hover:shadow-[0_12px_40px_rgb(0_0_0/0.14)]"
    >
      <div className="relative isolate aspect-[16/10] overflow-hidden bg-night">
        <CoverArt cover={post.cover} hoverZoom />
        <span className="absolute top-4 left-4 rounded-full bg-black/35 px-3 py-1 text-fine font-semibold text-white backdrop-blur-md">
          {post.categoryLabel}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-6">
        <time dateTime={post.date} className="text-fine text-ink-secondary">
          {post.dateLabel}
        </time>
        <Heading className="text-[21px] leading-snug font-semibold tracking-tight group-hover:underline group-hover:underline-offset-4">
          {post.title}
        </Heading>
        <p className="line-clamp-3 text-body text-ink-secondary">{post.summary}</p>
        <div className="mt-auto flex flex-col gap-4 pt-2">
          <Tags tags={post.tags} max={3} className="text-ink-secondary" />
          <div className="flex items-center justify-between border-t border-hairline pt-4 text-fine">
            <span className="text-ink-tertiary">{post.readTimeLabel}</span>
            <span className="font-medium text-accent-ink" aria-hidden>
              →
            </span>
          </div>
        </div>
      </div>
    </a>
  );
}
