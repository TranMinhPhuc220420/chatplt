/**
 * Single source of truth for personal details and page copy.
 * Edit this file to personalize the site; components only read from here.
 */

export const site = {
  name: "Your Name",
  handle: "yourname",
  domainSuffix: ".dev",
  role: "Full-stack Developer",
  email: "hello@example.com",
  /** Public URL, used for metadata, sitemap and OG image links. */
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  description:
    "Full-stack developer crafting fast web apps with Python, MERN, Google Cloud and AI from Gemini, OpenAI and Claude.",
  socials: [
    { label: "GitHub", href: "https://github.com/" },
    { label: "LinkedIn", href: "https://www.linkedin.com/" },
    { label: "Upwork", href: "https://www.upwork.com/" },
  ],
} as const;

export const navLinks = [
  { href: "#work", label: "Work" },
  { href: "#projects", label: "Projects" },
  { href: "#story", label: "Process" },
  { href: "#contact", label: "Contact" },
] as const;

export interface Feature {
  icon: string;
  eyebrow: string;
  title: string;
  body: string;
}

export const features: Feature[] = [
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

export interface Project {
  title: string;
  summary: string;
  /** Short outcome shown as a big number/label. */
  metric: { value: string; label: string };
  tags: string[];
  href: string;
  /** CSS background for the project's cover art. */
  cover: string;
}

/** Placeholder case studies: replace with real work. */
export const projects: Project[] = [
  {
    title: "AI Support Copilot",
    summary:
      "A Gemini + Claude assistant inside Google Workspace that drafts replies from a company knowledge base.",
    metric: { value: "-62%", label: "first-response time" },
    tags: ["FastAPI", "Vertex AI", "Gmail API", "RAG"],
    href: "#contact",
    cover:
      "radial-gradient(circle at 25% 30%, #7b61ff 0%, transparent 50%), radial-gradient(circle at 80% 70%, #00c2ff 0%, transparent 55%), linear-gradient(135deg, #1b1446, #06243f)",
  },
  {
    title: "Retail Analytics Platform",
    summary:
      "Event pipeline and dashboards on Google Cloud for a chain of stores, from Pub/Sub ingestion to BigQuery.",
    metric: { value: "40M", label: "events per day" },
    tags: ["Cloud Run", "Pub/Sub", "BigQuery", "React"],
    href: "#contact",
    cover:
      "radial-gradient(circle at 75% 25%, #ff4f8b 0%, transparent 50%), radial-gradient(circle at 20% 80%, #ffb200 0%, transparent 55%), linear-gradient(135deg, #4a0f2e, #3d1d00)",
  },
  {
    title: "Booking SaaS",
    summary:
      "Multi-tenant MERN app with Stripe billing, calendar sync and a Next.js marketing site.",
    metric: { value: "99.98%", label: "uptime last year" },
    tags: ["MongoDB", "Express", "Next.js", "Stripe"],
    href: "#contact",
    cover:
      "radial-gradient(circle at 30% 30%, #00e0a4 0%, transparent 50%), radial-gradient(circle at 70% 75%, #3d7bff 0%, transparent 55%), linear-gradient(135deg, #003b33, #0b1f4d)",
  },
];
