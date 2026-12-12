import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { BlogIndex } from "@/components/blog/BlogIndex";
import { CompactPostCard, FeaturedPostCard } from "@/components/blog/PostCard";
import { GlassButton } from "@/components/glass/GlassButton";
import { GlassNav } from "@/components/glass/GlassNav";
import { GlassCard } from "@/components/liquid-glass/glass-card";
import { Reveal } from "@/components/motion/Reveal";
import { Footer } from "@/components/sections/Footer";
import { SkipLink } from "@/components/SkipLink";
import { CoverArt } from "@/components/visuals/CoverArt";
import { MeshBackdrop } from "@/components/visuals/MeshBackdrop";
import { blogCategories, categoryCovers, posts } from "@/content/blog";
import { hasLocale, localeTags, locales, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries";
import { format, formatDate } from "@/i18n/format";
import { countLabel, toCardData, updatedDate } from "@/lib/blog";

export async function generateMetadata({ params }: PageProps<"/[lang]/blog">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const { blog } = await getDictionary(lang);
  return {
    title: blog.title,
    description: blog.description,
    alternates: {
      canonical: `/${lang}/blog`,
      languages: Object.fromEntries(locales.map((l) => [localeTags[l], `/${l}/blog`])),
      types: { "application/rss+xml": `/${lang}/blog/rss.xml` },
    },
    openGraph: { type: "website", url: `/${lang}/blog`, title: blog.title, description: blog.description },
  };
}

const delay = (seconds: number): CSSProperties => ({ animationDelay: `${seconds}s` });

/** Apple Newsroom-style index: hero with bento, topics, filterable grid, archive. */
export default async function BlogPage({ params }: PageProps<"/[lang]/blog">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const b = dict.blog;
  const cards = posts.map((p) => toCardData(p, lang, b));
  const [featured, ...rest] = cards;
  const secondary = rest.slice(0, 2);

  const topics = blogCategories
    .map((key) => ({ key, count: posts.filter((p) => p.category === key).length }))
    .filter((t) => t.count > 0);

  const lastUpdated = posts.map((p) => updatedDate(p) ?? p.date).sort().at(-1);
  const stats = [
    { value: String(posts.length), label: b.stats.posts },
    { value: String(topics.length), label: b.stats.topics },
    { value: String(posts.reduce((sum, p) => sum + p.readingMinutes, 0)), label: b.stats.minutes },
    ...(lastUpdated ? [{ value: formatDate(lastUpdated, localeTags[lang]), label: b.stats.updated, small: true }] : []),
  ];

  return (
    <>
      <SkipLink label={dict.nav.skip} />
      <GlassNav lang={lang} dict={dict.nav} />
      <main id="main">
        {/* Hero: headline, stats and the featured bento on a night stage */}
        <section className="relative isolate overflow-hidden bg-[#07070c] text-white">
          <MeshBackdrop variant="night" stripes={false} />
          <div className="relative mx-auto max-w-apple-wide px-6 pt-36 pb-20 md:pt-44 md:pb-28">
            <div className="flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-[720px]">
                <p className="animate-fade-up mb-5 text-lede font-semibold text-white/70" style={delay(0.1)}>
                  {b.eyebrow}
                </p>
                <h1 className="text-hero">
                  {b.headline.map((line, i) => (
                    <span
                      key={line}
                      className={i === 0 ? "animate-rise-text block" : "animate-rise-text block text-white/55"}
                      style={{ animationDuration: `${1 + i * 0.2}s` }}
                    >
                      {line}
                    </span>
                  ))}
                </h1>
                <p className="animate-rise-text mt-6 max-w-[600px] text-lede text-white/75">{b.description}</p>
              </div>

              <div className="animate-rise w-full lg:w-auto" style={delay(0.5)}>
                <GlassCard className="w-full lg:w-[380px]">
                  <dl className="grid grid-cols-2 gap-x-6 gap-y-5 p-6">
                    {stats.map((s) => (
                      <div key={s.label}>
                        <dt className="text-fine opacity-70">{s.label}</dt>
                        <dd className={s.small ? "mt-1 text-body font-semibold" : "mt-1 text-[34px] leading-none font-semibold tracking-tight"}>
                          {s.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </GlassCard>
              </div>
            </div>

            {featured && (
              <div className="mt-16 grid gap-6 lg:grid-cols-3">
                <Reveal fade={false} className="lg:col-span-2">
                  <section aria-label={b.featured} className="h-full">
                    <FeaturedPostCard post={featured} eyebrow={b.featured} />
                  </section>
                </Reveal>
                {secondary.length > 0 && (
                  <section aria-labelledby="also-new" className="flex flex-col gap-4">
                    <h2 id="also-new" className="text-fine font-semibold tracking-wide text-white/60 uppercase">
                      {b.alsoNew}
                    </h2>
                    <ul className="grid flex-1 gap-6 sm:grid-cols-2 lg:grid-cols-1">
                      {secondary.map((post, i) => (
                        <li key={post.slug}>
                          <Reveal delay={0.08 * (i + 1)} className="h-full">
                            <CompactPostCard post={post} />
                          </Reveal>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Topics */}
        <section className="bg-canvas py-24 text-ink md:py-32">
          <div className="mx-auto max-w-apple-wide px-6">
            <Reveal className="mb-12 max-w-[640px]">
              <h2 className="text-headline">{b.topicsTitle}</h2>
              <p className="mt-4 text-lede text-ink-secondary">{b.topicsLede}</p>
            </Reveal>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {topics.map((topic, i) => (
                <li key={topic.key}>
                  <Reveal delay={0.06 * i} className="h-full">
                    <a
                      href={`#topic-${topic.key}`}
                      className="group relative isolate flex h-full min-h-[260px] flex-col justify-end overflow-hidden rounded-card bg-night p-6 text-white"
                    >
                      <CoverArt cover={categoryCovers[topic.key]} hoverZoom />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" aria-hidden />
                      <span className="relative text-fine font-semibold tracking-wide text-white/70 uppercase">
                        {countLabel(topic.count, b.topicCountOne, b.topicCount)}
                      </span>
                      <span className="relative mt-1 text-title">
                        {b.categories[topic.key].label} <span aria-hidden className="inline-block transition-transform group-hover:translate-x-1">›</span>
                      </span>
                      <span className="relative mt-2 text-body text-white/80">{b.categories[topic.key].blurb}</span>
                    </a>
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* All articles: search + topic filter */}
        <section className="bg-canvas-alt py-24 text-ink md:py-32">
          <div className="mx-auto max-w-apple-wide px-6">
            <BlogIndex
              posts={cards}
              categories={topics.map((t) => ({ key: t.key, label: b.categories[t.key].label }))}
              dict={b}
            />
          </div>
        </section>

        <Archive lang={lang} dict={b} />

        {/* Subscribe */}
        <section className="relative isolate overflow-hidden bg-[#07070c] py-24 text-white md:py-32">
          <MeshBackdrop variant="night" stripes={false} />
          <div className="relative mx-auto max-w-apple px-6">
            <Reveal>
              <GlassCard className="w-full rounded-stage">
                <div className="flex flex-col items-start gap-8 p-8 md:flex-row md:items-center md:justify-between md:p-14">
                  <div className="max-w-[520px]">
                    <h2 className="text-headline">{b.subscribeTitle}</h2>
                    <p className="mt-4 text-lede opacity-80">{b.subscribeBody}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-3">
                    <GlassButton href={`/${lang}/blog/rss.xml`}>
                      <RssIcon />
                      {b.rss}
                    </GlassButton>
                    <GlassButton href={`/${lang}#contact`} variant="secondary">
                      {b.contact} <span aria-hidden>→</span>
                    </GlassButton>
                  </div>
                </div>
              </GlassCard>
            </Reveal>
          </div>
        </section>
      </main>
      <Footer lang={lang} dict={dict} showContact={false} />
    </>
  );
}

/** Every post grouped by year, as a compact table of contents. */
function Archive({ lang, dict }: { lang: Locale; dict: Dictionary["blog"] }) {
  const byYear = new Map<string, typeof posts[number][]>();
  for (const post of posts) {
    const year = post.date.slice(0, 4);
    byYear.set(year, [...(byYear.get(year) ?? []), post]);
  }
  const monthDay = new Intl.DateTimeFormat(localeTags[lang], { month: "short", day: "numeric", timeZone: "UTC" });

  return (
    <section aria-labelledby="archive" className="bg-canvas py-24 text-ink md:py-32">
      <div className="mx-auto max-w-apple px-6">
        <div className="mb-12">
          <h2 id="archive" className="text-headline">
            {dict.archive}
          </h2>
          <p className="mt-4 text-lede text-ink-secondary">{dict.archiveLede}</p>
        </div>
        {[...byYear].map(([year, items]) => (
          <div key={year} className="grid gap-4 border-t border-hairline py-8 md:grid-cols-[160px_1fr]">
            <h3 className="text-title text-ink-tertiary">{year}</h3>
            <ul className="flex flex-col">
              {items.map((post) => (
                <li key={post.slug}>
                  <a
                    href={`/${lang}/blog/${post.slug}`}
                    className="group grid grid-cols-[72px_1fr] items-baseline gap-4 rounded-xl py-3 md:grid-cols-[88px_1fr_auto]"
                  >
                    <time dateTime={post.date} className="text-body text-ink-secondary tabular-nums">
                      {monthDay.format(new Date(`${post.date}T00:00:00Z`))}
                    </time>
                    <span>
                      <span className="text-[19px] leading-snug font-semibold group-hover:underline group-hover:underline-offset-4">
                        {post.title[lang]}
                      </span>
                      <span className="mt-1 block text-fine text-ink-secondary uppercase">
                        {dict.categories[post.category].label}
                      </span>
                    </span>
                    <span className="hidden text-fine text-ink-tertiary md:block">
                      {format(dict.readTime, { minutes: post.readingMinutes })}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

function RssIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="currentColor">
      <circle cx="5" cy="19" r="2.2" />
      <path d="M3 10.5a10.5 10.5 0 0 1 10.5 10.5h-3A7.5 7.5 0 0 0 3 13.5v-3Zm0-6.5A17 17 0 0 1 20 21h-3A14 14 0 0 0 3 7V4Z" />
    </svg>
  );
}
