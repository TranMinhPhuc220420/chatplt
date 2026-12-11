import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { lang as rootLang } from "next/root-params";
import { ChatApp } from "@/components/chat/ChatApp";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

// Root params only: awaiting `params` here would include the unknown [id] of
// /chat/[id] and turn the route into runtime data (see [id]/page.tsx).
// Static on purpose: on the `/[lang]/chat/[id]` fallback shell, any
// generateMetadata (even "use cache" + root params) counts as runtime data and
// fails the prerender. The tab title comes from the root layout's template.
export const metadata: Metadata = {
  title: "Chat",
  // A personal, client-side app surface: nothing for search engines here.
  robots: { index: false, follow: false },
};

/**
 * The chat UI lives in the layout so it persists across /chat and /chat/[id]:
 * switching conversations only changes the URL, never remounts the sidebar.
 */
export default async function ChatLayout({ children }: LayoutProps<"/[lang]/chat">) {
  const lang = await rootLang();
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);

  return (
    <>
      {/*
        No <Suspense> on purpose: ChatApp reads nothing request-time on the
        server, so the route prerenders fully. If a dynamic hook sneaks in,
        the build fails loudly instead of the Worker silently serving a shell.
      */}
      {/* Without JS the glass never draws: show the CSS look instead of hiding it (useGlassBoot). */}
      <noscript>
        <style>{"[data-glass-boot] [data-glass-host]{opacity:1!important}"}</style>
      </noscript>
      <ChatApp lang={lang} dict={dict.chat} languageLabel={dict.footer.language} />
      {children}
    </>
  );
}

