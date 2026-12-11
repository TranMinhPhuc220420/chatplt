import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GlassNav } from "@/components/glass/GlassNav";
import { SkipLink } from "@/components/SkipLink";
import { Features } from "@/components/sections/Features";
import { Footer } from "@/components/sections/Footer";
import { Hero } from "@/components/sections/Hero";
import { Projects } from "@/components/sections/Projects";
import { ScrollStory } from "@/components/sections/ScrollStory";
import { site } from "@/content/site";
import { hasLocale, localeTags, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  const title = `${site.name} — ${dict.meta.role}`;

  return {
    title: { absolute: title },
    description: dict.meta.description,
    alternates: {
      canonical: `/${lang}`,
      languages: Object.fromEntries(locales.map((l) => [localeTags[l], `/${l}`])),
    },
    openGraph: {
      type: "website",
      url: `/${lang}`,
      siteName: site.name,
      locale: localeTags[lang].replace("-", "_"),
      title,
      description: dict.meta.description,
    },
    twitter: { card: "summary_large_image", title, description: dict.meta.description },
  };
}

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);

  return (
    <>
      <SkipLink label={dict.nav.skip} />
      <GlassNav lang={lang} dict={dict.nav} />
      <main id="main">
        <Hero dict={dict.hero} description={dict.meta.description} />
        <Features dict={dict.features} />
        <Projects lang={lang} dict={dict.projects} />
        <ScrollStory dict={dict.story} />
      </main>
      <Footer lang={lang} dict={dict} />
    </>
  );
}
