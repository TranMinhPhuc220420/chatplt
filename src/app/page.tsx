import { GlassNav } from "@/components/glass/GlassNav";
import { Features } from "@/components/sections/Features";
import { Footer } from "@/components/sections/Footer";
import { Hero } from "@/components/sections/Hero";
import { ScrollStory } from "@/components/sections/ScrollStory";

export default function Home() {
  return (
    <>
      <GlassNav />
      <main>
        <Hero />
        <Features />
        <ScrollStory />
      </main>
      <Footer />
    </>
  );
}
