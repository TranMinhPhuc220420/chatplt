import { GlassNav } from "@/components/glass/GlassNav";
import { Features } from "@/components/sections/Features";
import { Footer } from "@/components/sections/Footer";
import { Hero } from "@/components/sections/Hero";
import { Projects } from "@/components/sections/Projects";
import { ScrollStory } from "@/components/sections/ScrollStory";

export default function Home() {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:rounded-full focus:bg-accent focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      <GlassNav />
      <main id="main">
        <Hero />
        <Features />
        <Projects />
        <ScrollStory />
      </main>
      <Footer />
    </>
  );
}
