import { GlassCard } from "@/components/glass/GlassCard";
import { Reveal } from "@/components/motion/Reveal";
import { MeshBackdrop } from "@/components/visuals/MeshBackdrop";

const FEATURES = [
  {
    icon: "⚡️",
    eyebrow: "Backend",
    title: "Python APIs",
    body: "FastAPI and Flask services that are typed, tested and ready for production traffic.",
  },
  {
    icon: "🧩",
    eyebrow: "Frontend",
    title: "MERN & Next.js",
    body: "Interfaces that feel native: responsive, accessible and animated with intent.",
  },
  {
    icon: "☁️",
    eyebrow: "Cloud",
    title: "Google Cloud",
    body: "Cloud Run, Firestore, Pub/Sub and Workspace automation, with AWS on the side.",
  },
  {
    icon: "✨",
    eyebrow: "AI",
    title: "LLM integration",
    body: "Gemini, OpenAI and Claude wired into real workflows: RAG, agents and tools.",
  },
  {
    icon: "🌏",
    eyebrow: "Clients",
    title: "Built for Japan",
    body: "Years of shipping for Japanese teams, with the attention to detail that demands.",
  },
  {
    icon: "🎓",
    eyebrow: "Mentoring",
    title: "Growing teams",
    body: "Coaching interns from first commit to confident pull request.",
  },
];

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
          {FEATURES.map((f, i) => (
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
