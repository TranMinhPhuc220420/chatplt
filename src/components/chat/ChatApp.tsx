"use client";

import { generateId } from "ai";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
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
import { AccountMenu } from "./AccountMenu";
import { ChatSidebar } from "./ChatSidebar";
import { ChatThread } from "./ChatThread";
import { GlassIconButton } from "./GlassIconButton";
import { NewChatIcon, SidebarIcon } from "./icons";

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

/**
 * Whether the desktop sidebar is open, remembered in localStorage. Through
 * useSyncExternalStore: the route is prerendered, so the server (and the first
 * client render) assume "open" and the saved value applies right after.
 */
const SIDEBAR_KEY = "chat:sidebar:v1";
const sidebarListeners = new Set<() => void>();
const sidebarPref = {
  subscribe(listener: () => void) {
    sidebarListeners.add(listener);
    return () => void sidebarListeners.delete(listener);
  },
  get(): boolean {
    try {
      return localStorage.getItem(SIDEBAR_KEY) !== "closed";
    } catch {
      return true;
    }
  },
  set(open: boolean) {
    try {
      localStorage.setItem(SIDEBAR_KEY, open ? "open" : "closed");
    } catch {
      // Storage disabled: fall back to the default on the next read.
    }
    sidebarListeners.forEach((l) => l());
  },
};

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
  const desktopOpen = useSyncExternalStore(sidebarPref.subscribe, sidebarPref.get, () => true);
  const [mobileOpen, setMobileOpen] = useState(false);
  // Off until the saved sidebar state is applied, so a closed sidebar doesn't
  // slide shut on every load.
  const [animate, setAnimate] = useState(false);
  const sidebarVisible = isDesktop ? desktopOpen : mobileOpen;

  useEffect(() => {
    const frame = requestAnimationFrame(() => setAnimate(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const toggleSidebar = () => (isDesktop ? sidebarPref.set(!desktopOpen) : setMobileOpen((o) => !o));

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMobileOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  useEffect(() => {
    document.title = current ? `${current.title} — ${dict.title}` : dict.title;
  }, [current, dict.title]);

  // ⌘/Ctrl + Shift + O starts a new chat, as in most chat apps.
  const newChatRef = useRef<() => void>(() => {});
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "o") {
        e.preventDefault();
        newChatRef.current();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const newChat = () => {
    setDraftId(generateId());
    if (routeId) navigate(`/${lang}/chat`);
    setMobileOpen(false);
  };

  useEffect(() => {
    newChatRef.current = newChat;
  });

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

  let content: React.ReactNode;
  if (list === null || pathname === null) {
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
    <div className="flex h-dvh overflow-hidden bg-canvas text-ink">
      <div
        aria-hidden
        onClick={() => setMobileOpen(false)}
        className={cn(
          "fixed inset-0 z-30 bg-black/40 transition-opacity duration-300 md:hidden",
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />

      <aside
        id="chat-sidebar"
        inert={!sidebarVisible}
        className={cn(
          "fixed inset-y-0 left-0 z-40 shrink-0 overflow-hidden ease-apple md:static md:z-auto md:translate-x-0",
          animate && "transition-[translate,margin] duration-300 motion-reduce:transition-none",
          mobileOpen ? "translate-x-0 shadow-2xl md:shadow-none" : "-translate-x-full",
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
        <header className="flex h-16 shrink-0 items-center gap-2 px-3 md:px-4">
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
          {/* The open conversation, so a closed sidebar still says where you are. */}
          <p className="hidden min-w-0 flex-1 truncate px-2 text-center text-[14px] font-medium text-ink-secondary md:block">
            {routeId && current ? current.title : ""}
          </p>
          <GlassIconButton
            size="lg"
            label={dict.newChat}
            onClick={newChat}
            className={cn("ml-auto md:ml-0", desktopOpen && "md:hidden")}
          >
            <NewChatIcon />
          </GlassIconButton>
          <AccountMenu lang={lang} dict={dict} />
        </header>
        {content}
      </main>
    </div>
  );
}
