import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ComponentType } from "react";
import { AskAssistant } from "@/components/chat/AskAssistant";
import { GlassNav } from "@/components/glass/GlassNav";
import { GlassCard } from "@/components/liquid-glass/glass-card";
import { Reveal } from "@/components/motion/Reveal";
import { Footer } from "@/components/sections/Footer";
import { SkipLink } from "@/components/SkipLink";
import { CoverArt } from "@/components/visuals/CoverArt";
import { getProject, projects } from "@/content/site";
import { hasLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

async function load(params: PageProps<"/[lang]/projects/[slug]">["params"]) {
  const { lang, slug } = await params;
  const project = getProject(slug);
  if (!hasLocale(lang) || !project) notFound();
  const dict = await getDictionary(lang);
  return { lang, project, dict, copy: dict.projects.items[project.slug] };
}

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/projects/[slug]">): Promise<Metadata> {
  const { lang, project, copy } = await load(params);
  return {
    title: copy.title,
    description: copy.summary,
    alternates: { canonical: `/${lang}/projects/${project.slug}` },
    openGraph: { title: copy.title, description: copy.summary },
  };
}

/** MDX body for a project in a locale (one file per slug and locale). */
async function loadBody(slug: string, lang: Locale): Promise<ComponentType> {
  const mod: { default: ComponentType } = await import(`@/content/projects/${slug}.${lang}.mdx`);
  return mod.default;
}

export default async function CaseStudyPage({ params }: PageProps<"/[lang]/projects/[slug]">) {
  const { lang, project, dict, copy } = await load(params);
  const Body = await loadBody(project.slug, lang);

  const index = projects.findIndex((p) => p.slug === project.slug);
  const next = projects[(index + 1) % projects.length];
  const nextCopy = dict.projects.items[next.slug];
  const cs = dict.caseStudy;

  const facts = [
    { label: cs.role, value: copy.role },
    { label: cs.year, value: project.year },
    { label: cs.stack, value: project.tags.join(" · ") },
    { label: cs.result, value: `${project.metricValue} ${copy.metricLabel}` },
  ];

  return (
    <>
      <SkipLink label={dict.nav.skip} />
      <GlassNav lang={lang} dict={dict.nav} />
      <main id="main">
        {/* Hero: cover art with a liquid glass title panel */}
        <section
         
          className="relative isolate flex min-h-[88svh] items-end overflow-hidden bg-night text-white"
        >
          <CoverArt cover={project.cover} />
          <div className="relative mx-auto w-full max-w-apple-wide px-4 pt-32 pb-6 md:px-6 md:pb-10">
            <a
              href={`/${lang}#projects`}
              className="mb-4 inline-block py-2 text-body text-white/80 hover:text-white hover:underline"
            >
              <span aria-hidden>‹ </span>
              {cs.back}
            </a>
            <GlassCard className="w-full rounded-[36px]">
              <div className="flex flex-col gap-6 p-8 md:flex-row md:items-end md:justify-between md:p-12">
                <div>
                  <p className="mb-3 text-lede font-semibold opacity-70">{cs.eyebrow}</p>
                  <h1 className="text-headline">{copy.title}</h1>
                  <p className="mt-4 max-w-[620px] text-lede opacity-85">{copy.summary}</p>
                </div>
                <div className="shrink-0 md:text-right">
                  <p className="text-[56px] leading-none font-semibold tracking-tight md:text-[72px]">
                    {project.metricValue}
                  </p>
                  <p className="mt-2 text-body opacity-80">{copy.metricLabel}</p>
                </div>
              </div>
            </GlassCard>
          </div>
        </section>

        {/* Facts */}
        <section className="bg-canvas text-ink">
          <dl className="mx-auto grid max-w-apple grid-cols-2 gap-8 px-6 py-16 md:grid-cols-4">
            {facts.map((fact) => (
              <div key={fact.label} className="border-t border-hairline pt-4">
                <dt className="text-fine font-semibold text-ink-secondary uppercase">{fact.label}</dt>
                <dd className="mt-2 text-body text-ink">{fact.value}</dd>
              </div>
            ))}
          </dl>

          {/* Story */}
          <Reveal className="mx-auto max-w-[692px] px-6 pb-16">
            <article>
              <Body />
            </article>
          </Reveal>

          <div className="mx-auto max-w-[692px] px-6 pb-32">
            <AskAssistant lang={lang} dict={dict.askAssistant} kind="project" title={copy.title} />
          </div>
        </section>

        {/* Next project + CTA */}
        <section className="bg-canvas-alt px-6 py-24 text-ink">
          <div className="mx-auto grid max-w-apple gap-6 md:grid-cols-2">
            <a
              href={`/${lang}/projects/${next.slug}`}
              className="group relative isolate flex min-h-[260px] flex-col justify-end overflow-hidden rounded-stage bg-night p-8 text-white"
            >
              <CoverArt cover={next.cover} hoverZoom />
              {/* Scrim: the cover's bright rings ran right through the label. */}
              <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent" />
              <span className="relative text-fine font-semibold text-white/85 uppercase">{cs.next}</span>
              <span className="relative mt-2 text-title">
                {nextCopy.title} <span aria-hidden>›</span>
              </span>
            </a>
            <div className="flex min-h-[260px] flex-col justify-end rounded-stage bg-canvas p-8">
              <p className="text-title">{cs.cta}</p>
              <a
                href={`/${lang}#contact`}
                className="mt-6 self-start rounded-full bg-accent px-6 py-3 text-[17px] font-medium text-white transition-colors hover:bg-accent-hover"
              >
                {cs.ctaButton}
              </a>
            </div>
          </div>
        </section>
      </main>
      <Footer lang={lang} dict={dict} showContact={false} />
    </>
  );
}
