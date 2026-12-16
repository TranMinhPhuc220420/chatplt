import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackToTop } from "@/components/blog/BackToTop";
import { PostCard } from "@/components/blog/PostCard";
import { ReadingProgress } from "@/components/blog/ReadingProgress";
import { ShareBar } from "@/components/blog/ShareBar";
import { TableOfContents } from "@/components/blog/TableOfContents";
import { AskAssistant } from "@/components/chat/AskAssistant";
import { GlassButton } from "@/components/glass/GlassButton";
import { GlassNav } from "@/components/glass/GlassNav";
import { GlassCard } from "@/components/liquid-glass/glass-card";
import { Reveal } from "@/components/motion/Reveal";
import { Footer } from "@/components/sections/Footer";
import { SkipLink } from "@/components/SkipLink";
import { CoverArt } from "@/components/visuals/CoverArt";
import { MeshBackdrop } from "@/components/visuals/MeshBackdrop";
import { adjacentPosts, getPost, posts, relatedPosts, type Post } from "@/content/blog";
import { site } from "@/content/site";
import { hasLocale, localeTags, locales, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries";
import { format, formatDate } from "@/i18n/format";
import { cn } from "@/lib/cn";
import { loadPostBody, postPath, toCardData, updatedDate } from "@/lib/blog";

export function generateStaticParams() {
  return posts.map((p) => ({ slug: p.slug }));
}

async function load(params: PageProps<"/[lang]/blog/[slug]">["params"]) {
  const { lang, slug } = await params;
  const post = getPost(slug);
  if (!hasLocale(lang) || !post) notFound();
  const dict = await getDictionary(lang);
  return { lang, post, dict };
}

export async function generateMetadata({ params }: PageProps<"/[lang]/blog/[slug]">): Promise<Metadata> {
  const { lang, post } = await load(params);
  const title = post.title[lang];
  const description = post.summary[lang];
  return {
    title,
    description,
    keywords: [...post.tags],
    alternates: {
      canonical: postPath(lang, post.slug),
      languages: Object.fromEntries(locales.map((l) => [localeTags[l], postPath(l, post.slug)])),
    },
    openGraph: {
      type: "article",
      url: postPath(lang, post.slug),
      title,
      description,
      publishedTime: post.date,
      modifiedTime: updatedDate(post),
      authors: [site.name],
      tags: [...post.tags],
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

const BODY_ID = "article-body";

/** Initials on a gradient disc: a placeholder avatar until a real photo is added. */
function Avatar({ size = "md" }: { size?: "md" | "lg" }) {
  const initials = site.name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-accent via-[#bf5af2] to-[#ff375f] font-semibold text-white",
        size === "lg" ? "size-20 text-[26px]" : "size-11 text-[15px]",
      )}
    >
      {initials}
    </span>
  );
}

export default async function BlogPostPage({ params }: PageProps<"/[lang]/blog/[slug]">) {
  const { lang, post, dict } = await load(params);
  const Body = await loadPostBody(post.slug, lang);
  const b = dict.blog;
  const tag = localeTags[lang];
  const title = post.title[lang];
  const url = `${site.url}${postPath(lang, post.slug)}`;
  const updated = updatedDate(post);
  const related = relatedPosts(post.slug).map((p) => toCardData(p, lang, b));
  const { newer, older } = adjacentPosts(post.slug);
  const readTime = format(b.readTime, { minutes: post.readingMinutes });
  const category = b.categories[post.category];

  // Article structured data for search engines.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: title,
    description: post.summary[lang],
    datePublished: post.date,
    ...(updated && { dateModified: updated }),
    inLanguage: tag,
    keywords: post.tags.join(", "),
    articleSection: category.label,
    timeRequired: `PT${post.readingMinutes}M`,
    author: { "@type": "Person", name: site.name, url: site.url },
    mainEntityOfPage: url,
  };

  return (
    <>
      <SkipLink label={dict.nav.skip} />
      <ReadingProgress />
      <GlassNav lang={lang} dict={dict.nav} />
      <main id="main" className="bg-canvas text-ink">
        <script
          type="application/ld+json"
          // JSON.stringify output is safe here except for "<", escaped to keep </script> out.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
        <article>
          {/* Hero: full-bleed cover with a Liquid Glass title panel */}
          <header className="relative isolate flex min-h-[88svh] items-end overflow-hidden bg-night text-white">
            <CoverArt cover={post.cover} />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/20" />
            <div className="relative mx-auto w-full max-w-apple-wide px-4 pt-32 pb-6 md:px-6 md:pb-10">
              <a href={`/${lang}/blog`} className="mb-4 inline-block py-2 text-body text-white/80 hover:text-white hover:underline">
                <span aria-hidden>‹ </span>
                {b.back}
              </a>
              <GlassCard className="w-full rounded-[36px]">
                <div className="flex flex-col gap-5 p-7 md:p-12">
                  <p className="flex flex-wrap items-center gap-3 text-fine font-semibold uppercase">
                    <a href={`/${lang}/blog#topic-${post.category}`} className="rounded-full bg-current/15 px-3 py-1 hover:bg-current/25">
                      {category.label}
                    </a>
                    <span className="font-normal normal-case opacity-80">{readTime}</span>
                  </p>
                  <h1 className="max-w-[900px] text-headline">{title}</h1>
                  <p className="max-w-[720px] text-lede opacity-85">{post.summary[lang]}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-current/15 pt-5">
                    <div className="flex items-center gap-3">
                      <Avatar />
                      <div className="text-body leading-tight">
                        <p className="font-semibold">
                          <span className="sr-only">{b.by} </span>
                          {site.name}
                        </p>
                        <p className="text-fine opacity-75">{dict.meta.role}</p>
                      </div>
                    </div>
                    <p className="text-body opacity-80">
                      <time dateTime={post.date}>{formatDate(post.date, tag)}</time>
                      {updated && (
                        <>
                          <span aria-hidden> · </span>
                          {b.updated} <time dateTime={updated}>{formatDate(updated, tag)}</time>
                        </>
                      )}
                    </p>
                  </div>
                </div>
              </GlassCard>
            </div>
          </header>

          {/* Facts row */}
          <dl className="mx-auto grid max-w-apple grid-cols-2 gap-8 px-6 py-14 md:grid-cols-4">
            {[
              { label: b.published, value: <time dateTime={post.date}>{formatDate(post.date, tag)}</time> },
              { label: b.readingTime, value: readTime },
              { label: b.topic, value: category.label },
              { label: b.tags, value: post.tags.slice(0, 3).join(" · ") },
            ].map((fact) => (
              <div key={fact.label} className="border-t border-hairline pt-4">
                <dt className="text-fine font-semibold text-ink-secondary uppercase">{fact.label}</dt>
                <dd className="mt-2 text-body text-ink">{fact.value}</dd>
              </div>
            ))}
          </dl>

          {/* Three columns on wide screens: TOC · article · share */}
          <div className="mx-auto grid max-w-apple-wide gap-10 px-6 pb-24 lg:grid-cols-[200px_minmax(0,1fr)] xl:grid-cols-[200px_minmax(0,1fr)_200px]">
            <aside className="hidden lg:block">
              <div className="sticky top-28">
                <TableOfContents containerId={BODY_ID} title={b.toc} variant="sidebar" />
              </div>
            </aside>

            <div className="mx-auto w-full max-w-[692px] min-w-0">
              <Takeaways items={post.takeaways[lang]} title={b.takeaways} />
              <TableOfContents containerId={BODY_ID} title={b.toc} variant="inline" className="mb-12 lg:hidden" />

              <Reveal>
                <div id={BODY_ID}>
                  <Body />
                </div>
              </Reveal>

              {/* Tags + share */}
              <div className="mt-16 flex flex-col gap-6 border-t border-hairline pt-8">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="mr-2 text-fine font-semibold text-ink-secondary uppercase">{b.tags}</span>
                  {post.tags.map((t) => (
                    <span key={t} className="rounded-full bg-canvas-alt px-3 py-1.5 text-fine font-medium text-ink">
                      {t}
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <ShareBar url={url} title={title} dict={b} />
                  <BackToTop label={b.backToTop} />
                </div>
              </div>

              <AskAssistant lang={lang} dict={dict.askAssistant} kind="post" title={title} className="mt-12" />
              <AuthorCard lang={lang} dict={dict} />
              <PostNav lang={lang} dict={b} newer={newer} older={older} />
            </div>

            <aside className="hidden xl:block">
              <div className="sticky top-28 flex flex-col gap-8">
                <ShareBar url={url} title={title} dict={b} orientation="vertical" />
                <BackToTop label={b.backToTop} />
              </div>
            </aside>
          </div>
        </article>

        {/* Keep reading */}
        {related.length > 0 && (
          <section aria-labelledby="keep-reading" className="bg-canvas-alt px-6 py-24">
            <div className="mx-auto max-w-apple-wide">
              <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
                <h2 id="keep-reading" className="text-headline">
                  {b.more}
                </h2>
                <a href={`/${lang}/blog`} className="text-body text-accent-ink hover:underline">
                  {b.viewAll} <span aria-hidden>›</span>
                </a>
              </div>
              <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {related.map((p, i) => (
                  <li key={p.slug}>
                    <Reveal delay={0.06 * i} className="h-full">
                      <PostCard post={p} />
                    </Reveal>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* CTA */}
        <section className="relative isolate overflow-hidden bg-[#07070c] px-6 py-24 text-white md:py-32">
          <MeshBackdrop variant="night" stripes={false} />
          <div className="relative mx-auto flex max-w-apple flex-col items-center text-center">
            <h2 className="text-headline">{b.cta}</h2>
            <p className="mt-4 max-w-[560px] text-lede text-white/75">{b.ctaBody}</p>
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <GlassButton href={`/${lang}#contact`}>{b.ctaButton}</GlassButton>
              <GlassButton href={`/${lang}#projects`} variant="secondary">
                {dict.nav.sections.projects} <span aria-hidden>→</span>
              </GlassButton>
            </div>
          </div>
        </section>
      </main>
      <Footer lang={lang} dict={dict} showContact={false} />
    </>
  );
}

/** "Key takeaways" box shown before the article body. */
function Takeaways({ items, title }: { items: readonly string[]; title: string }) {
  if (items.length === 0) return null;
  return (
    <section
      aria-label={title}
      className="relative mb-12 overflow-hidden rounded-card bg-canvas-alt p-7 md:p-8"
    >
      <div aria-hidden className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-accent via-[#bf5af2] to-[#ff375f]" />
      <h2 className="mb-5 flex items-center gap-2 text-[19px] font-semibold text-ink">
        <span aria-hidden>✦</span>
        {title}
      </h2>
      <ol className="flex flex-col gap-4">
        {items.map((item, i) => (
          <li key={item} className="flex gap-4 text-body text-ink">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-ink text-fine font-semibold text-canvas">
              {i + 1}
            </span>
            <span>{item}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function AuthorCard({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const b = dict.blog;
  return (
    <section aria-labelledby="about-author" className="mt-12 rounded-card bg-canvas-alt p-7 md:p-8">
      <h2 id="about-author" className="mb-5 text-fine font-semibold tracking-wide text-ink-secondary uppercase">
        {b.authorTitle}
      </h2>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <Avatar size="lg" />
        <div className="min-w-0">
          <p className="text-[21px] font-semibold text-ink">{site.name}</p>
          <p className="text-body text-ink-secondary">{dict.meta.role}</p>
          <p className="mt-3 text-body text-ink-secondary">{b.authorBio}</p>
          <ul className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-body">
            {site.socials.map((s) => (
              <li key={s.label}>
                <a href={s.href} target="_blank" rel="noopener noreferrer" className="text-accent-ink hover:underline">
                  {s.label}
                </a>
              </li>
            ))}
            <li>
              <a href={`/${lang}#contact`} className="font-medium text-accent-ink hover:underline">
                {b.contact} <span aria-hidden>›</span>
              </a>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}

function PostNav({
  lang,
  dict,
  newer,
  older,
}: {
  lang: Locale;
  dict: Dictionary["blog"];
  newer?: Post;
  older?: Post;
}) {
  if (!newer && !older) return null;
  const item = (post: Post, label: string, align: "start" | "end") => (
    <a
      href={postPath(lang, post.slug)}
      rel={align === "start" ? "next" : "prev"}
      className={cn(
        "group flex h-full flex-col gap-2 rounded-card border border-hairline p-6 transition-colors hover:border-ink-tertiary",
        align === "end" && "sm:items-end sm:text-right",
      )}
    >
      <span className="text-fine font-semibold text-ink-secondary uppercase">
        {align === "start" && <span aria-hidden>‹ </span>}
        {label}
        {align === "end" && <span aria-hidden> ›</span>}
      </span>
      <span className="text-[17px] leading-snug font-semibold text-ink group-hover:underline group-hover:underline-offset-4">
        {post.title[lang]}
      </span>
    </a>
  );
  return (
    <nav aria-label={`${dict.newer} / ${dict.older}`} className="mt-6 grid gap-4 sm:grid-cols-2">
      <div>{newer && item(newer, dict.newer, "start")}</div>
      <div>{older && item(older, dict.older, "end")}</div>
    </nav>
  );
}
