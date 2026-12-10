import { GlassCard } from "@/components/glass/GlassCard";
import { Reveal } from "@/components/motion/Reveal";
import { MeshBackdrop } from "@/components/visuals/MeshBackdrop";
import { featureIcons } from "@/content/site";
import type { Dictionary } from "@/i18n/dictionaries/en";

export function Features({ dict }: { dict: Dictionary["features"] }) {
  return (
    <section
      id="work"
      data-nav-theme="dark"
      className="relative isolate overflow-hidden bg-night py-32 text-white"
    >
      <MeshBackdrop variant="night" />

      <div className="relative mx-auto max-w-apple-wide px-6">
        <Reveal className="mx-auto mb-16 max-w-apple text-center">
          <p className="mb-4 text-lede font-semibold text-accent-on-dark">{dict.eyebrow}</p>
          <h2 className="text-headline">
            {dict.title[0]}
            <br />
            <span className="text-white/60">{dict.title[1]}</span>
          </h2>
        </Reveal>

        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {dict.items.map((item, i) => (
            <li key={item.title}>
              <Reveal fade={false} delay={(i % 3) * 0.08} className="h-full">
                <GlassCard
                  icon={featureIcons[i]}
                  eyebrow={item.eyebrow}
                  title={item.title}
                  className="min-h-[280px]"
                >
                  {item.body}
                </GlassCard>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
