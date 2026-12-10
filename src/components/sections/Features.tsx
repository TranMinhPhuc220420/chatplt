import { GlassCard } from "@/components/glass/GlassCard";
import { Reveal } from "@/components/motion/Reveal";
import { MeshBackdrop } from "@/components/visuals/MeshBackdrop";
import { features } from "@/content/site";

export function Features() {
  return (
    <section
      id="work"
      data-nav-theme="dark"
      className="relative isolate overflow-hidden bg-night py-32 text-white"
    >
      <MeshBackdrop variant="night" />

      <div className="relative mx-auto max-w-apple-wide px-6">
        <Reveal className="mx-auto mb-16 max-w-apple text-center">
          <p className="mb-4 text-lede font-semibold text-accent-on-dark">What I do</p>
          <h2 className="text-headline">
            Everything you need.
            <br />
            <span className="text-white/60">Nothing you don&apos;t.</span>
          </h2>
        </Reveal>

        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => (
            <li key={f.title}>
              <Reveal fade={false} delay={(i % 3) * 0.08} className="h-full">
                <GlassCard
                  icon={f.icon}
                  eyebrow={f.eyebrow}
                  title={f.title}
                  className="min-h-[280px]"
                >
                  {f.body}
                </GlassCard>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
