import { GlassSurface } from "@/components/glass/GlassSurface";
import { Reveal } from "@/components/motion/Reveal";
import { CoverArt } from "@/components/visuals/CoverArt";
import { projects, type ProjectMeta, type ProjectSlug } from "@/content/site";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { format } from "@/i18n/format";
import { cn } from "@/lib/cn";

type ProjectsDict = Dictionary["projects"];

interface TileProps {
  project: ProjectMeta;
  copy: ProjectsDict["items"][ProjectSlug];
  dict: ProjectsDict;
  href: string;
  featured: boolean;
}

function ProjectTile({ project, copy, dict, href, featured }: TileProps) {
  return (
    <article
      className={cn(
        "group relative isolate overflow-hidden rounded-stage bg-night text-white",
        featured ? "min-h-[560px] md:min-h-[600px]" : "min-h-[520px]",
      )}
    >
      <CoverArt cover={project.cover} hoverZoom />

      <div className="relative flex flex-col items-start gap-2 p-8 md:p-12">
        <p className="text-[56px] leading-none font-semibold tracking-tight md:text-[72px]">
          {project.metricValue}
        </p>
        <p className="text-lede text-white/80">{copy.metricLabel}</p>
      </div>

      <div className="absolute inset-x-4 bottom-4 md:inset-x-6 md:bottom-6">
        <GlassSurface
          className="w-full"
          cornerRadius={28}
          tintClassName="bg-black/20"
          displacementScale={56}
          blurAmount={0.3}
          saturation={160}
          aberrationIntensity={1.5}
          elasticity={0.03}
          liquid="desktop"
        >
          <div
            className={cn(
              "flex flex-col gap-4 p-6 md:p-8",
              featured && "md:flex-row md:items-end md:justify-between md:gap-12",
            )}
          >
            <div className="flex flex-col gap-2">
              <h3 className="text-title">{copy.title}</h3>
              <p className="max-w-[520px] text-body text-white/85">{copy.summary}</p>
              <ul className="mt-2 flex flex-wrap gap-2" aria-label={dict.stackLabel}>
                {project.tags.map((tag) => (
                  <li
                    key={tag}
                    className="rounded-full bg-white/15 px-3 py-1 text-fine font-medium text-white/90"
                  >
                    {tag}
                  </li>
                ))}
              </ul>
            </div>
            <a
              href={href}
              className="shrink-0 text-body font-medium whitespace-nowrap text-white hover:underline"
            >
              {dict.readMore} <span aria-hidden>›</span>
              <span className="sr-only"> {format(dict.readMoreSr, { title: copy.title })}</span>
            </a>
          </div>
        </GlassSurface>
      </div>
    </article>
  );
}

export function Projects({ lang, dict }: { lang: Locale; dict: ProjectsDict }) {
  return (
    <section id="projects" data-nav-theme="light" className="bg-canvas py-32 text-ink">
      <div className="mx-auto max-w-apple-wide px-6">
        <Reveal className="mx-auto mb-16 max-w-apple text-center">
          <p className="mb-4 text-lede font-semibold text-accent-ink">{dict.eyebrow}</p>
          <h2 className="text-headline">
            {dict.title[0]}
            <br />
            <span className="text-ink-secondary">{dict.title[1]}</span>
          </h2>
        </Reveal>

        <ul className="grid gap-6 md:grid-cols-2">
          {projects.map((project, i) => (
            <li key={project.slug} className={cn(i === 0 && "md:col-span-2")}>
              <Reveal fade={false} delay={i === 0 ? 0 : (i % 2) * 0.08} className="h-full">
                <ProjectTile
                  project={project}
                  copy={dict.items[project.slug]}
                  dict={dict}
                  href={`/${lang}/projects/${project.slug}`}
                  featured={i === 0}
                />
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
