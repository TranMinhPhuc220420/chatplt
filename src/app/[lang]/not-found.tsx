import { lang as rootLang } from "next/root-params";
import { MeshBackdrop } from "@/components/visuals/MeshBackdrop";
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

  return (
    <main className="relative isolate flex min-h-[100svh] items-center justify-center overflow-hidden bg-[#07070c] px-6 text-center text-white">
      <MeshBackdrop variant="night" />
      <div className="relative max-w-apple">
        <p className="mb-4 text-lede font-semibold text-white/60">404</p>
        <h1 className="text-headline">{dict.notFound.title}</h1>
        <p className="mx-auto mt-6 max-w-[520px] text-lede text-white/80">{dict.notFound.body}</p>
        <a
          href={`/${lang}`}
          className="mt-10 inline-block rounded-full bg-accent px-8 py-4 text-[17px] font-medium text-white hover:bg-accent-hover"
        >
          {dict.notFound.home}
        </a>
      </div>
    </main>
  );
}
