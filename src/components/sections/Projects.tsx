import { GlassSurface } from "@/components/glass/GlassSurface";
import { Reveal } from "@/components/motion/Reveal";
import { projects, type Project } from "@/content/site";
import { cn } from "@/lib/cn";

/** Cover art: brand gradient + crisp rings/stripes so the glass panel visibly refracts. */
function CoverArt({ cover }: { cover: string }) {
  return (
    <div
      aria-hidden
      // Only this sibling layer scales on hover; the glass panel never does.
      className="absolute inset-0 transition-transform duration-700 ease-apple group-hover:scale-105"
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

function ProjectTile({ project, featured }: { project: Project; featured: boolean }) {
  return (
    <article
      className={cn(
        "group relative isolate overflow-hidden rounded-stage bg-night text-white",
        featured ? "min-h-[560px] md:min-h-[600px]" : "min-h-[520px]",
      )}
    >
      <CoverArt cover={project.cover} />

      <div className="relative flex flex-col items-start gap-2 p-8 md:p-12">
        <p className="text-[56px] leading-none font-semibold tracking-tight md:text-[72px]">
          {project.metric.value}
        </p>
        <p className="text-lede text-white/80">{project.metric.label}</p>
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
              <h3 className="text-title">{project.title}</h3>
              <p className="max-w-[520px] text-body text-white/85">{project.summary}</p>
              <ul className="mt-2 flex flex-wrap gap-2" aria-label="Tech stack">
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
              href={project.href}
              className="shrink-0 text-body font-medium whitespace-nowrap text-white hover:underline"
            >
              Read case study <span aria-hidden>›</span>
              <span className="sr-only"> about {project.title}</span>
            </a>
          </div>
        </GlassSurface>
      </div>
    </article>
  );
}

export function Projects() {
  return (
    <section id="projects" data-nav-theme="light" className="bg-canvas py-32 text-ink">
      <div className="mx-auto max-w-apple-wide px-6">
        <Reveal className="mx-auto mb-16 max-w-apple text-center">
          <p className="mb-4 text-lede font-semibold text-accent-ink">Selected projects</p>
          <h2 className="text-headline">
            Real problems.
            <br />
            <span className="text-ink-secondary">Shipped solutions.</span>
          </h2>
        </Reveal>

        <ul className="grid gap-6 md:grid-cols-2">
          {projects.map((project, i) => (
            <li key={project.title} className={cn(i === 0 && "md:col-span-2")}>
              <Reveal fade={false} delay={i === 0 ? 0 : (i % 2) * 0.08} className="h-full">
                <ProjectTile project={project} featured={i === 0} />
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
