import { ContactForm } from "@/components/contact/ContactForm";
import { LocaleList } from "@/components/i18n/LocaleSwitch";
import { ThemeSwitch } from "@/components/theme/ThemeSwitch";
import { site } from "@/content/site";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { formatNodes } from "@/i18n/format";

/** Captured into the static shell at build time (re-generated on each build). */
async function CopyrightYear() {
  "use cache";
  return <>{new Date().getFullYear()}</>;
}

interface FooterProps {
  lang: Locale;
  dict: Dictionary;
  /** Hide the contact form (e.g. on pages with their own CTA). */
  showContact?: boolean;
}

/** apple.com-style footer: contact form, link columns, fine print. */
export function Footer({ lang, dict, showContact = true }: FooterProps) {
  const home = `/${lang}`;
  const columns = [
    {
      title: dict.footer.columns.work,
      links: [
        { label: dict.footer.whatIDo, href: `${home}#work` },
        { label: dict.nav.sections.projects, href: `${home}#projects` },
        { label: dict.nav.sections.story, href: `${home}#story` },
        { label: dict.nav.blog, href: `${home}/blog` },
      ],
    },
    {
      title: dict.footer.columns.stack,
      links: [
        { label: "Python · FastAPI", href: `${home}#work` },
        { label: "MERN · Next.js", href: `${home}#work` },
        { label: "Google Cloud", href: `${home}#work` },
      ],
    },
    { title: dict.footer.columns.connect, links: site.socials },
  ];

  return (
    <footer id="contact" className="bg-canvas-alt text-ink">
      {showContact && (
        <div className="mx-auto max-w-apple px-6 py-32 text-center">
          <h2 className="text-headline">{dict.contact.title}</h2>
          <p className="mx-auto mt-6 mb-12 max-w-[560px] text-lede text-ink-secondary">
            {dict.contact.lede}
          </p>
          <ContactForm dict={dict.contact} />
          <p className="mt-8 text-body text-ink-secondary">
            {formatNodes(dict.contact.orEmail, {
              email: (
                <a href={`mailto:${site.email}`} className="text-accent-ink underline underline-offset-4 hover:decoration-2">
                  {site.email}
                </a>
              ),
            })}
          </p>
        </div>
      )}

      <div className="mx-auto max-w-apple px-6 pt-8 pb-8 text-fine text-ink-secondary">
        <div className="grid grid-cols-2 gap-8 border-t border-hairline pt-8 sm:grid-cols-3">
          {columns.map((col) => (
            <div key={col.title}>
              <h3 className="mb-2 font-semibold text-ink">{col.title}</h3>
              {/* Phones: taller links (a ~30px target each) instead of a gap between them. */}
              <ul className="flex flex-col gap-0.5 sm:gap-2">
                {col.links.map((link) => {
                  const external = link.href.startsWith("http");
                  return (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        className="inline-block py-1.5 hover:text-ink hover:underline sm:py-0"
                        {...(external && { target: "_blank", rel: "noopener noreferrer" })}
                      >
                        {link.label}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-col gap-4 border-t border-hairline pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <p>{formatNodes(dict.footer.rights, { year: <CopyrightYear />, name: site.name })}</p>
            <a href={`/${lang}/privacy`} className="inline-block py-1.5 hover:text-ink hover:underline sm:py-0">
              {dict.footer.privacy}
            </a>
            <a href={`/${lang}/terms`} className="inline-block py-1.5 hover:text-ink hover:underline sm:py-0">
              {dict.footer.terms}
            </a>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <ThemeSwitch dict={dict.footer.theme} />
            <LocaleList current={lang} label={dict.footer.language} className="flex items-center gap-3" />
          </div>
        </div>
        <p className="mt-4">{dict.footer.builtWith}</p>
      </div>
    </footer>
  );
}
