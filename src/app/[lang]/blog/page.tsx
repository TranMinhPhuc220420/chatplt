import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogIndex } from "@/components/blog/BlogIndex";
import { FeaturedPostCard } from "@/components/blog/PostCard";
import { GlassNav } from "@/components/glass/GlassNav";
import { Reveal } from "@/components/motion/Reveal";
import { Footer } from "@/components/sections/Footer";
import { SkipLink } from "@/components/SkipLink";
import { blogCategories, posts } from "@/content/blog";
import { hasLocale, localeTags, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { toCardData } from "@/lib/blog";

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

/** Apple Newsroom-style index: masthead, featured story, filterable grid. */
export default async function BlogPage({ params }: PageProps<"/[lang]/blog">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const cards = posts.map((p) => toCardData(p, lang, dict.blog));
  const [featured] = cards;
  const categories = blogCategories
    .filter((key) => posts.some((p) => p.category === key))
    .map((key) => ({ key, label: dict.blog.categories[key] }));

  return (
    <>
      <SkipLink label={dict.nav.skip} />
      <GlassNav lang={lang} dict={dict.nav} />
      <main id="main" className="bg-canvas-alt text-ink">
        {/* Masthead */}
        <header className="mx-auto max-w-apple-wide px-6 pt-36 pb-12 md:pt-44">
          <Reveal className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 className="text-hero">{dict.blog.title}</h1>
              <p className="mt-4 max-w-[620px] text-lede text-ink-secondary">{dict.blog.description}</p>
            </div>
            <a
              href={`/${lang}/blog/rss.xml`}
              className="flex shrink-0 items-center gap-2 self-start text-body text-accent-ink hover:underline md:self-auto"
            >
              <RssIcon />
              {dict.blog.rss}
            </a>
          </Reveal>
        </header>

        {featured && (
          <section aria-label={dict.blog.featured} className="mx-auto max-w-apple-wide px-6 pb-20">
            <Reveal fade={false}>
              <FeaturedPostCard post={featured} eyebrow={dict.blog.featured} />
            </Reveal>
          </section>
        )}

        <section className="mx-auto max-w-apple-wide px-6 pb-32">
          <BlogIndex posts={cards} featuredSlug={featured?.slug} categories={categories} dict={dict.blog} />
        </section>
      </main>
      <Footer lang={lang} dict={dict} showContact={false} />
    </>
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
