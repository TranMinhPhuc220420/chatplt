import { lang as rootLang } from "next/root-params";
import { MeshBackdrop } from "@/components/visuals/MeshBackdrop";
import { site } from "@/content/site";
import { defaultLocale, hasLocale, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

/** not-found receives no params: read the locale root param instead. */
async function currentLocale(): Promise<Locale> {
  const value = await rootLang();
  return value && hasLocale(value) ? value : defaultLocale;
}

export default async function NotFound() {
  const lang = await currentLocale();
  const dict = await getDictionary(lang);
  const home = `/${lang}`;
  // Somewhere useful to go next, besides home.
  const links = [
    { label: dict.nav.sections.projects, href: `${home}#projects` },
    { label: dict.nav.blog, href: `${home}/blog` },
    { label: dict.nav.chat, href: `${home}/chat` },
    { label: dict.nav.sections.contact, href: `${home}#contact` },
  ];

  return (
    <main
      id="main"
      className="relative isolate flex min-h-[100svh] items-center justify-center overflow-hidden bg-[#07070c] px-6 text-center text-white"
    >
      {/*
        A real title in the tab and history, not just the site name. React
        hoists it into <head>; a not-found `metadata` export is not applied
        here (Next adds the noindex itself).
      */}
      <title>{`${dict.notFound.metaTitle} — ${site.name}`}</title>
      <MeshBackdrop variant="night" />
      <div className="relative max-w-apple">
        <p className="mb-4 text-lede font-semibold text-white/70">404</p>
        <h1 className="text-headline">{dict.notFound.title}</h1>
        <p className="mx-auto mt-6 max-w-[520px] text-lede text-white/85">{dict.notFound.body}</p>
        <a
          href={home}
          className="mt-10 inline-block rounded-full bg-accent px-8 py-4 text-[17px] font-medium text-white hover:bg-accent-hover"
        >
          {dict.notFound.home}
        </a>
        <nav aria-label={dict.notFound.suggestions} className="mt-10">
          <p className="text-fine font-semibold tracking-wide text-white/70 uppercase">{dict.notFound.suggestions}</p>
          <ul className="mt-3 flex flex-wrap justify-center gap-2">
            {links.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="inline-flex min-h-11 items-center rounded-full border border-white/20 bg-white/10 px-5 text-body text-white backdrop-blur-md transition-colors hover:bg-white/20"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </main>
  );
}
