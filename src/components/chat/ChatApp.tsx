"use client";

import { generateId } from "ai";
import { useCallback, useEffect, useRef, useState } from "react";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import { GlassSelect } from "@/components/liquid-glass/glass-select";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { cn } from "@/lib/cn";
import { chatModels, isChatModel, type ChatModelId } from "@/lib/chat/models";
import { navigate, useClientPathname } from "@/lib/chat/location";
import { conversations, useConversations } from "@/lib/chat/store";
import { useChatModel } from "@/lib/chat/useChatModel";
import { ChatSidebar } from "./ChatSidebar";
import { ChatThread } from "./ChatThread";
import { GlassIconButton } from "./GlassIconButton";
import { NewChatIcon, SidebarIcon } from "./icons";
import { useGlassBoot } from "./useGlassBoot";

type ChatDict = Dictionary["chat"];

function idFromPath(pathname: string): string | null {
  const raw = /\/chat\/([^/]+)\/?$/.exec(pathname)?.[1];
  if (!raw) return null;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

const modelOptions = chatModels.map((m) => ({ value: m.id, label: m.label }));

/** Model switch: the kit's select (48px), so the header is a 48px row. */
function ModelPicker({ dict, value, onChange }: { dict: ChatDict; value: ChatModelId; onChange: (id: ChatModelId) => void }) {
  return (
    <GlassSelect
      label={<span className="sr-only">{dict.model}</span>}
      options={modelOptions}
      value={value}
      onValueChange={(next) => isChatModel(next) && onChange(next)}
      className="w-40"
    />
  );
}

interface ChatAppProps {
  lang: Locale;
  dict: ChatDict;
  languageLabel: string;
}

/**
 * Client shell for /[lang]/chat and /[lang]/chat/[id]. It lives in the chat
 * layout, so it stays mounted while the URL changes; the URL is updated with
 * the History API instead of a server round trip (see lib/chat/location.ts).
 */
export function ChatApp({ lang, dict, languageLabel }: ChatAppProps) {
  const pathname = useClientPathname();
  const routeId = pathname ? idFromPath(pathname) : null;
  // A fresh id for the next conversation; it becomes the URL once a message is sent.
  // Client-only: the route is prerendered, and random values can't be baked into
  // static HTML. Nothing renders it before hydration (content waits for the URL).
  const [draftId, setDraftId] = useState(() => (typeof window === "undefined" ? "" : generateId()));
  const threadId = routeId ?? draftId;

  const list = useConversations();
  const current = list?.find((c) => c.id === threadId);
  const [model, setModel] = useChatModel();

  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [desktopOpen, setDesktopOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const sidebarVisible = isDesktop ? desktopOpen : mobileOpen;

  const toggleSidebar = () => (isDesktop ? setDesktopOpen((o) => !o) : setMobileOpen((o) => !o));

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMobileOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  useEffect(() => {
    document.title = current ? `${current.title} — ${dict.title}` : dict.title;
  }, [current, dict.title]);

  const newChat = () => {
    setDraftId(generateId());
    if (routeId) navigate(`/${lang}/chat`);
    setMobileOpen(false);
  };

  const open = (id: string) => {
    if (id !== routeId) navigate(`/${lang}/chat/${encodeURIComponent(id)}`);
    setMobileOpen(false);
  };

  const onCreated = useCallback(
    (id: string) => {
      // Replace, not push: "back" should leave the chat, not return to an empty draft.
      navigate(`/${lang}/chat/${encodeURIComponent(id)}`, "replace");
    },
    [lang],
  );

  const remove = (id: string) => {
    conversations.remove(id);
    if (id === routeId) newChat();
  };

  const hydrated = list !== null && pathname !== null;
  // Glass hosts stay hidden until their first WebGL frame, then fade in (no CSS-fallback flash).
  const rootRef = useRef<HTMLDivElement>(null);
  const glassBooting = useGlassBoot(rootRef, hydrated);

  let content: React.ReactNode;
  if (!hydrated) {
    // Hydrating: history and the URL are only known on the client.
    content = <div className="flex-1" />;
  } else if (routeId && !current) {
    content = (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-body text-ink-secondary">{dict.notFound}</p>
        <GlassButton material="tinted" onClick={newChat} className="bg-ink text-canvas">
          {dict.newChat}
        </GlassButton>
      </div>
    );
  } else {
    content = (
      <ChatThread
        key={threadId}
        id={threadId}
        lang={lang}
        dict={dict}
        model={model}
        initialMessages={current?.messages ?? []}
        onCreated={onCreated}
      />
    );
  }

  return (
    <div ref={rootRef} data-glass-boot={glassBooting ? "" : undefined} className="flex h-dvh overflow-hidden bg-canvas text-ink">
      {mobileOpen && (
        <div aria-hidden className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={() => setMobileOpen(false)} />
      )}

      <aside
        id="chat-sidebar"
        inert={!sidebarVisible}
        className={cn(
          "fixed inset-y-0 left-0 z-40 shrink-0 transition-[translate,margin] duration-300 ease-apple md:static md:z-auto md:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
          desktopOpen ? "md:ml-0" : "md:-ml-[272px]",
        )}
      >
        <ChatSidebar
          lang={lang}
          dict={dict}
          languageLabel={languageLabel}
          pathname={pathname}
          list={list}
          activeId={routeId}
          onNewChat={newChat}
          onOpen={open}
          onRename={conversations.rename}
          onDelete={remove}
          onClose={toggleSidebar}
        />
      </aside>

      <main className="flex min-w-0 flex-1 flex-col">
        {/* One 48px row: the select sets the height, the buttons take `lg`. */}
        <header className="flex h-16 shrink-0 items-center gap-2 px-3">
          <GlassIconButton
            size="lg"
            label={dict.openSidebar}
            onClick={toggleSidebar}
            aria-controls="chat-sidebar"
            aria-expanded={sidebarVisible}
            className={cn(desktopOpen && "md:hidden")}
          >
            <SidebarIcon />
          </GlassIconButton>
          <ModelPicker dict={dict} value={model} onChange={setModel} />
          <GlassIconButton
            size="lg"
            label={dict.newChat}
            onClick={newChat}
            className={cn("ml-auto", desktopOpen && "md:hidden")}
          >
            <NewChatIcon />
          </GlassIconButton>
        </header>
        {content}
      </main>
    </div>
  );
}
