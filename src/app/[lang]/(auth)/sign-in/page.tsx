import type { Metadata } from "next";
import { hasLocale, localeTags, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

export async function generateMetadata({ params }: PageProps<"/[lang]/sign-in">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const { title, description } = (await getDictionary(lang)).auth.meta.signIn;
  return {
    title,
    description,
    alternates: {
      canonical: `/${lang}/sign-in`,
      languages: Object.fromEntries(locales.map((l) => [localeTags[l], `/${l}/sign-in`])),
    },
    // An account page: nothing for search engines, but its links may be followed.
    robots: { index: false, follow: true },
  };
}

// Rendering happens in ../layout.tsx (AuthShell), which keeps the card across both modes.
export default function SignInPage() {
  return null;
}
