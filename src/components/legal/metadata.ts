import type { Metadata } from "next";
import { hasLocale, localeTags, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import type { LegalDoc } from "./LegalPage";

/** Title, description, canonical and hreflang for /[lang]/privacy and /[lang]/terms. */
export async function legalMetadata(lang: string, doc: LegalDoc): Promise<Metadata> {
  if (!hasLocale(lang)) return {};
  const copy = (await getDictionary(lang)).legal[doc];
  return {
    title: copy.title,
    description: copy.description,
    alternates: {
      canonical: `/${lang}/${doc}`,
      languages: Object.fromEntries(locales.map((l) => [localeTags[l], `/${l}/${doc}`])),
    },
  };
}
