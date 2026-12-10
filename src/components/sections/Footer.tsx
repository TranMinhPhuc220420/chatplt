import { site } from "@/content/site";

const COLUMNS = [
  {
    title: "Work",
    links: [
      { label: "What I do", href: "#work" },
      { label: "Projects", href: "#projects" },
      { label: "Process", href: "#story" },
    ],
  },
  {
    title: "Stack",
    links: [
      { label: "Python · FastAPI", href: "#work" },
      { label: "MERN · Next.js", href: "#work" },
      { label: "Google Cloud", href: "#work" },
    ],
  },
  { title: "Connect", links: site.socials },
];

/** Captured into the static shell at build time (re-generated on each build). */
async function CopyrightYear() {
  "use cache";
  return <>{new Date().getFullYear()}</>;
}

/** Minimal apple.com-style footer: contact CTA, link columns, fine print. */
export function Footer() {
  return (
    <footer id="contact" data-nav-theme="light" className="bg-canvas-alt text-ink">
      <div className="mx-auto max-w-apple px-6 py-32 text-center">
        <h2 className="text-headline">Let&apos;s build something.</h2>
        <p className="mx-auto mt-6 max-w-[560px] text-lede text-ink-secondary">
          Have a project in mind, or just want to talk shop? My inbox is open.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-6">
          <a
            href={`mailto:${site.email}`}
            className="rounded-full bg-accent px-8 py-4 text-[17px] font-medium text-white transition-colors duration-300 ease-apple hover:bg-accent-hover"
          >
            Say hello
          </a>
          <a href="#projects" className="text-[17px] text-accent-ink hover:underline">
            See my work ›
          </a>
        </div>
      </div>

      <div className="mx-auto max-w-apple px-6 pb-8 text-fine text-ink-secondary">
        <div className="grid grid-cols-2 gap-8 border-t border-hairline pt-8 sm:grid-cols-3">
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <h3 className="mb-2 font-semibold text-ink">{col.title}</h3>
              <ul className="flex flex-col gap-2">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      className="hover:text-ink hover:underline"
                      {...(link.href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-hairline pt-4 sm:flex-row sm:justify-between">
          <p>Copyright © <CopyrightYear /> {site.name}. All rights reserved.</p>
          <p>Built with Next.js, Tailwind CSS, Motion &amp; liquid-glass-react.</p>
        </div>
      </div>
    </footer>
  );
}
