import { GlassNav } from "@/components/glass/GlassNav";
import { Footer } from "@/components/sections/Footer";
import { SkipLink } from "@/components/SkipLink";
import { LEGAL_UPDATED } from "@/content/legal";
import { site } from "@/content/site";
import { localeTags, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { formatDate, formatNodes } from "@/i18n/format";


export type LegalDoc = "privacy" | "terms";

/** Plain, readable legal page: one column of headed lists on the light canvas. */
export function LegalPage({ lang, dict, doc }: { lang: Locale; dict: Dictionary; doc: LegalDoc }) {
  const copy = dict.legal[doc];
  const other: LegalDoc = doc === "privacy" ? "terms" : "privacy";
  const email = (
    <a href={`mailto:${site.email}`} className="text-accent-ink underline-offset-4 hover:underline">
      {site.email}
    </a>
  );

  return (
    <>
      <SkipLink label={dict.nav.skip} />
      <GlassNav lang={lang} dict={dict.nav} />
      <main id="main" className="bg-canvas px-6 pt-36 pb-24 text-ink">
        <article className="mx-auto max-w-[720px]">
          <header className="mb-12">
            <h1 className="text-headline">{copy.title}</h1>
            <p className="mt-4 text-lede text-ink-secondary">{copy.intro}</p>
            <p className="mt-4 text-fine text-ink-tertiary">
              {formatNodes(dict.legal.lastUpdated, {
                date: <time dateTime={LEGAL_UPDATED}>{formatDate(LEGAL_UPDATED, localeTags[lang])}</time>,
              })}
            </p>
          </header>

          {copy.sections.map((section) => (
            <section key={section.heading} className="mb-10">
              <h2 className="mb-3 text-[24px] leading-tight font-semibold">{section.heading}</h2>
              <ul className="flex list-disc flex-col gap-2 pl-5 text-body text-ink-secondary marker:text-ink-tertiary">
                {section.items.map((item) => (
                  <li key={item}>{formatNodes(item, { email })}</li>
                ))}
              </ul>
            </section>
          ))}

          <footer className="mt-16 border-t border-hairline pt-6 text-fine text-ink-secondary">
            <p>{dict.legal.draftNote}</p>
            <p className="mt-3">
              {dict.legal.related}:{" "}
              <a href={`/${lang}/${other}`} className="text-accent-ink underline-offset-4 hover:underline">
                {dict.legal[other].title}
              </a>
            </p>
          </footer>
        </article>
      </main>
      <Footer lang={lang} dict={dict} showContact={false} />
    </>
  );
}
