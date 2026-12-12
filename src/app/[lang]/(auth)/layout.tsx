import { notFound } from "next/navigation";
import { lang as rootLang } from "next/root-params";
import { AuthShell } from "@/components/auth/AuthShell";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

/**
 * Sign in and sign up render here, in one persistent shell, so switching
 * between them morphs the card instead of loading a new page. Like the chat,
 * the pages themselves render nothing.
 */
export default async function AuthLayout({ children }: LayoutProps<"/[lang]">) {
  const lang = await rootLang();
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);

  return (
    <>
      <AuthShell lang={lang} dict={dict.auth} skip={dict.nav.skip} />
      {children}
    </>
  );
}
