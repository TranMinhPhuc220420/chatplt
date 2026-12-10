import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChatApp } from "@/components/chat/ChatApp";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

export async function generateMetadata({ params }: LayoutProps<"/[lang]/chat">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return {
    title: dict.chat.title,
    // A personal, client-side app surface: nothing for search engines here.
    robots: { index: false, follow: false },
    alternates: { canonical: `/${lang}/chat` },
  };
}

/**
 * The chat UI lives in the layout so it persists across /chat and /chat/[id]:
 * switching conversations only changes the URL, never remounts the sidebar.
 */
export default async function ChatLayout({ children, params }: LayoutProps<"/[lang]/chat">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);

  return (
    <>
      {/*
        ChatApp reads the URL (usePathname) and localStorage, both request/client
        data, so it streams in behind a static skeleton of the same layout.
      */}
      <Suspense fallback={<ChatSkeleton />}>
        <ChatApp lang={lang} dict={dict.chat} languageLabel={dict.footer.language} />
      </Suspense>
      {children}
    </>
  );
}

/** Same geometry as ChatApp (272px sidebar on md+, 56px header) to avoid layout shift. */
function ChatSkeleton() {
  return (
    <div aria-hidden className="flex h-dvh bg-canvas">
      <div className="hidden w-[272px] shrink-0 bg-canvas-alt md:block" />
      <div className="flex flex-1 flex-col">
        <div className="h-14" />
      </div>
    </div>
  );
}
