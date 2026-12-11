import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PostCard } from "@/components/blog/PostCard";
import { ShareBar } from "@/components/blog/ShareBar";
import { GlassNav } from "@/components/glass/GlassNav";
import { GlassCard } from "@/components/liquid-glass/glass-card";
import { Reveal } from "@/components/motion/Reveal";
import { Footer } from "@/components/sections/Footer";
import { SkipLink } from "@/components/SkipLink";
import { CoverArt } from "@/components/visuals/CoverArt";
import { getPost, posts, relatedPosts } from "@/content/blog";
import { site } from "@/content/site";
import { hasLocale, localeTags, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { format, formatDate } from "@/i18n/format";
import { loadPostBody, postPath, toCardData } from "@/lib/blog";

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
      authors: [site.name],
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function BlogPostPage({ params }: PageProps<"/[lang]/blog/[slug]">) {
  const { lang, post, dict } = await load(params);
  const Body = await loadPostBody(post.slug, lang);
  const b = dict.blog;
  const title = post.title[lang];
  const url = `${site.url}${postPath(lang, post.slug)}`;
  const related = relatedPosts(post.slug).map((p) => toCardData(p, lang, b));
  const readTime = format(b.readTime, { minutes: post.readingMinutes });

  // Article structured data for search engines.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: title,
    description: post.summary[lang],
    datePublished: post.date,
    inLanguage: localeTags[lang],
    author: { "@type": "Person", name: site.name },
    mainEntityOfPage: url,
  };

  return (
    <>
      <SkipLink label={dict.nav.skip} />
      <GlassNav lang={lang} dict={dict.nav} />
      <main id="main" className="bg-canvas text-ink">
        <script
          type="application/ld+json"
          // JSON.stringify output is safe here except for "<", escaped to keep </script> out.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
        <article>
          {/* Header */}
          <header className="mx-auto max-w-[692px] px-6 pt-36 md:pt-44">
            <a href={`/${lang}/blog`} className="mb-8 inline-block text-body text-accent-ink hover:underline">
              <span aria-hidden>‹ </span>
              {b.back}
            </a>
            <p className="flex flex-wrap items-center gap-x-2 text-fine font-semibold text-ink-secondary uppercase">
              <span>{b.categories[post.category]}</span>
              <span aria-hidden>·</span>
              <time dateTime={post.date} className="font-normal normal-case">
                {formatDate(post.date, localeTags[lang])}
              </time>
            </p>
            <h1 className="mt-4 text-headline">{title}</h1>
            <p className="mt-6 text-lede text-ink-secondary">{post.summary[lang]}</p>
            <ShareBar url={url} title={title} dict={b} className="mt-8" />
          </header>

          {/* Cover */}
          <div className="mx-auto max-w-apple-wide px-4 pt-12 pb-16 md:px-6">
            <div className="relative isolate aspect-[16/9] overflow-hidden rounded-stage bg-night text-white">
              <CoverArt cover={post.cover} />
              <div className="absolute bottom-4 left-4 md:bottom-6 md:left-6">
                <GlassCard className="rounded-full">
                  <p className="px-5 py-2.5 text-body font-medium">{readTime}</p>
                </GlassCard>
              </div>
            </div>
          </div>

          {/* Body */}
          <Reveal className="mx-auto max-w-[692px] px-6 pb-16">
            <Body />
          </Reveal>

          <footer className="mx-auto max-w-[692px] px-6 pb-24">
            <div className="flex flex-col gap-6 border-t border-hairline pt-8 sm:flex-row sm:items-center sm:justify-between">
              <ShareBar url={url} title={title} dict={b} />
              <a href={`/${lang}/blog`} className="text-body text-accent-ink hover:underline">
                {b.viewAll} <span aria-hidden>›</span>
              </a>
            </div>
          </footer>
        </article>

        {/* More from the blog */}
        {related.length > 0 && (
          <section className="bg-canvas-alt px-6 py-24">
            <div className="mx-auto max-w-apple-wide">
              <h2 className="mb-10 text-title">{b.more}</h2>
              <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {related.map((p) => (
                  <li key={p.slug}>
                    <PostCard post={p} />
                  </li>
                ))}
              </ul>
              <div className="mt-16 flex flex-col items-center gap-6 text-center">
                <p className="text-title">{b.cta}</p>
                <a
                  href={`/${lang}#contact`}
                  className="rounded-full bg-accent px-6 py-3 text-[17px] font-medium text-white transition-colors hover:bg-accent-hover"
                >
                  {b.ctaButton}
                </a>
              </div>
            </div>
          </section>
        )}
      </main>
      <Footer lang={lang} dict={dict} showContact={false} />
    </>
  );
}
