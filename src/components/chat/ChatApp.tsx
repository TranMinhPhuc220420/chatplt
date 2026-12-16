"use client";

import { generateId } from "ai";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type DragEvent } from "react";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import {
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuSeparator,
  GlassDropdownMenuTrigger,
} from "@/components/liquid-glass/glass-dropdown-menu";
import { GlassSelect } from "@/components/liquid-glass/glass-select";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { format } from "@/i18n/format";
import { cn } from "@/lib/cn";
import { chatModels, isChatModel, type ChatModelId } from "@/lib/chat/models";
import { navigate, useClientPathname } from "@/lib/chat/location";
import { readPromptParam, withoutPromptParam } from "@/lib/chat/prompt-link";
import { conversations, useConversations, type StoredConversation } from "@/lib/chat/store";
import { useChatModel } from "@/lib/chat/useChatModel";
import { AccountMenu } from "./AccountMenu";
import { CHAT_SEARCH_ID, ChatSidebar } from "./ChatSidebar";
import { ChatThread } from "./ChatThread";
import { ATTACH_FILES_EVENT } from "./Composer";
import { chatUrl, downloadConversation } from "./ExportMarkdown";
import { GlassIconButton } from "./GlassIconButton";
import { MoreIcon, NewChatIcon, SidebarIcon } from "./icons";
import { DownloadIcon, KeyboardIcon, LinkIcon, PinIcon, UnpinIcon, UploadIcon } from "./shell-icons";
import { ShortcutsDialog, shortcutHint, shortcutLabel, useIsApple } from "./ShortcutsDialog";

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

/** Where Esc, "/" and friends already mean something else. */
const OVERLAY_SELECTOR = '[role="dialog"],[role="alertdialog"],[role="menu"],[role="listbox"]';

function isEditable(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || target.matches("input, textarea, select"));
}

function hasFiles(e: DragEvent): boolean {
  return Array.from(e.dataTransfer.types).includes("Files");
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

  // A question typed in advance by an "Ask about this project" link (/chat?q=…).
  // Read once, client-only like `draftId`: nothing renders it before hydration,
  // the new-chat composer picks it up after.
  const [prefill, setPrefill] = useState(() =>
    typeof window === "undefined" ? null : readPromptParam(window.location.search),
  );
  // Drop `q` from the address bar, so a reload or a copied link doesn't type it again.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.has("q")) navigate(withoutPromptParam(url), "replace");
  }, []);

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

  const apple = useIsApple();
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  // A short confirmation ("Link copied"), announced politely and shown as a pill.
  const [notice, setNotice] = useState<{ text: string; key: number } | null>(null);
  const notify = (text: string) => setNotice({ text, key: Date.now() });
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 2600);
    return () => clearTimeout(timer);
  }, [notice]);

  const newChat = () => {
    setDraftId(generateId());
    setPrefill(null);
    if (routeId) navigate(`/${lang}/chat`);
    setMobileOpen(false);
  };

  /** Ctrl/⌘+K: open the sidebar if it is closed, then put the caret in the search. */
  const focusSearch = () => {
    if (isDesktop) {
      if (!desktopOpen) sidebarPref.set(true);
    } else {
      setMobileOpen(true);
    }
    // Two frames: the sidebar has to render without `inert` before it takes focus.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const target = document.getElementById(CHAT_SEARCH_ID) ?? document.querySelector<HTMLElement>("#chat-sidebar button");
        target?.focus();
      }),
    );
  };

  const copyLink = (id: string) => {
    navigator.clipboard.writeText(chatUrl(lang, id)).then(
      () => notify(dict.shell.linkCopied),
      () => notify(dict.shell.copyFailed),
    );
  };

  const exportChat = (conversation: StoredConversation) => {
    // The stored copy: complete once an answer settles (attachments keep only their names).
    const latest = conversations.get(conversation.id) ?? conversation;
    notify(format(dict.shell.exported, { name: downloadConversation(latest, dict, lang) }));
  };

  const togglePin = (conversation: StoredConversation) => conversations.setPinned(conversation.id, !conversation.pinned);

  // Global shortcuts. Read through a ref, so the listener is added once.
  const shortcutsRef = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    shortcutsRef.current = (e: KeyboardEvent) => {
      if (e.isComposing || e.defaultPrevented) return;
      const mod = apple ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey;
      const key = e.key.toLowerCase();
      const inOverlay = e.target instanceof Element && e.target.closest(OVERLAY_SELECTOR) !== null;

      if (mod && !e.altKey && (key === "/" || e.code === "Slash")) {
        e.preventDefault();
        setShortcutsOpen((o) => !o);
      } else if (inOverlay) {
        // A dialog or menu has the keyboard: leave the rest to it.
      } else if (mod && e.shiftKey && !e.altKey && key === "o") {
        e.preventDefault();
        newChat();
      } else if (mod && !e.shiftKey && !e.altKey && key === "k") {
        e.preventDefault();
        focusSearch();
      } else if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !isEditable(e.target)) {
        const composer = document.querySelector<HTMLTextAreaElement>("[data-chat-composer]");
        if (!composer) return;
        e.preventDefault();
        setMobileOpen(false);
        composer.focus();
      }
    };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => shortcutsRef.current(e);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // --- Drag and drop: files dropped anywhere on the chat go to the composer.
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);
  const canDrop = (e: DragEvent) => hasFiles(e) && document.querySelector("[data-chat-composer]") !== null;
  const onDragEnter = (e: DragEvent) => {
    if (!canDrop(e)) return;
    e.preventDefault();
    dragDepth.current += 1;
    setDragging(true);
  };
  const onDragOver = (e: DragEvent) => {
    if (!canDrop(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
  };
  const onDragLeave = (e: DragEvent) => {
    if (!hasFiles(e)) return;
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) setDragging(false);
  };
  const onDrop = (e: DragEvent) => {
    dragDepth.current = 0;
    setDragging(false);
    if (!canDrop(e)) return;
    e.preventDefault();
    document.dispatchEvent(new CustomEvent(ATTACH_FILES_EVENT, { detail: Array.from(e.dataTransfer.files) }));
  };
  // A file dropped outside the chat area (the sidebar, the header) must not
  // navigate the tab away to the file.
  useEffect(() => {
    const block = (e: globalThis.DragEvent) => {
      if (e.dataTransfer && Array.from(e.dataTransfer.types).includes("Files")) e.preventDefault();
    };
    window.addEventListener("dragover", block);
    window.addEventListener("drop", block);
    return () => {
      window.removeEventListener("dragover", block);
      window.removeEventListener("drop", block);
    };
  }, []);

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
        feedback={current?.feedback}
        prefill={routeId ? null : prefill}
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
        // Read by the composer: Esc closes the drawer before it stops anything.
        data-chat-drawer-open={!isDesktop && mobileOpen ? "" : undefined}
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
          visible={sidebarVisible}
          onNewChat={newChat}
          onOpen={open}
          onRename={conversations.rename}
          onTogglePin={togglePin}
          onCopyLink={copyLink}
          onExport={exportChat}
          onDelete={remove}
          onClose={toggleSidebar}
        />
      </aside>

      <main
        className="relative flex min-w-0 flex-1 flex-col"
        onDragEnter={onDragEnter}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
      >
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
            shortcut={shortcutHint(["mod", "Shift", "O"], apple)}
            onClick={newChat}
            className={cn("ml-auto md:ml-0", desktopOpen && "md:hidden")}
          >
            <NewChatIcon />
          </GlassIconButton>
          {/* Desktop only: phones reach the same actions from the chat's row in the sidebar. */}
          <div className="hidden shrink-0 md:block">
            <GlassDropdownMenu>
              <GlassDropdownMenuTrigger aria-label={dict.shell.chatOptions} title={dict.shell.chatOptions} className="!size-12 !px-0">
                <MoreIcon />
              </GlassDropdownMenuTrigger>
              <GlassDropdownMenuContent align="end" className="w-60">
                {routeId && current && (
                  <>
                    <GlassDropdownMenuItem onSelect={() => togglePin(current)}>
                      {current.pinned ? <UnpinIcon /> : <PinIcon />}
                      {current.pinned ? dict.shell.unpin : dict.shell.pin}
                    </GlassDropdownMenuItem>
                    <GlassDropdownMenuItem onSelect={() => copyLink(current.id)}>
                      <LinkIcon />
                      {dict.shell.copyLink}
                    </GlassDropdownMenuItem>
                    <GlassDropdownMenuItem onSelect={() => exportChat(current)}>
                      <DownloadIcon />
                      {dict.shell.exportMarkdown}
                    </GlassDropdownMenuItem>
                    <GlassDropdownMenuSeparator />
                  </>
                )}
                <GlassDropdownMenuItem onSelect={() => setShortcutsOpen(true)}>
                  <KeyboardIcon />
                  <span className="flex-1">{dict.shell.shortcuts}</span>
                  <span aria-hidden className="text-[13px] opacity-60">
                    {shortcutLabel(["mod", "/"], apple)}
                  </span>
                </GlassDropdownMenuItem>
              </GlassDropdownMenuContent>
            </GlassDropdownMenu>
          </div>
          <AccountMenu lang={lang} dict={dict} onShowShortcuts={() => setShortcutsOpen(true)} />
        </header>
        {content}

        {/* Drop target: drag-and-drop is a shortcut, the attach button stays the accessible way in. */}
        <div
          aria-hidden
          data-chat-dropzone=""
          className={cn(
            "pointer-events-none absolute inset-2 z-30 flex flex-col items-center justify-center gap-2 rounded-[28px] border-2 border-dashed border-accent bg-canvas/85 text-center backdrop-blur-sm transition-[opacity,visibility] duration-200 motion-reduce:transition-none",
            dragging ? "visible opacity-100" : "invisible opacity-0",
          )}
        >
          <span className="flex size-12 items-center justify-center rounded-full bg-accent/10 text-accent [&_svg]:size-6">
            <UploadIcon />
          </span>
          <p className="text-[17px] font-semibold text-ink">{dict.shell.dropTitle}</p>
          <p className="px-6 text-fine text-ink-secondary">{dict.shell.dropHint}</p>
        </div>

        <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-20 z-50 flex justify-center px-4">
          {notice && (
            <p
              key={notice.key}
              className="max-w-full rounded-full bg-ink px-4 py-2 text-center text-fine font-medium text-canvas shadow-lg"
            >
              {notice.text}
            </p>
          )}
        </div>
      </main>
      <ShortcutsDialog dict={dict} open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
    </div>
  );
}
