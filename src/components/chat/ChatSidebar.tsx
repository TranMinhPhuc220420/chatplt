"use client";

import { useEffect, useRef, useState } from "react";
import { localizedPath, rememberLocale } from "@/components/i18n/LocaleSwitch";
import { localeNames, locales, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { format } from "@/i18n/format";
import { cn } from "@/lib/cn";
import type { Conversation } from "@/lib/chat/types";
import { ArrowLeftIcon, MoreIcon, NewChatIcon, PencilIcon, SidebarIcon, TrashIcon } from "./icons";

type ChatDict = Dictionary["chat"];
type GroupKey = keyof ChatDict["groups"];

const DAY_MS = 86_400_000;

function groupByDate(list: Conversation[]): [GroupKey, Conversation[]][] {
  const startOfToday = new Date().setHours(0, 0, 0, 0);
  const groups: Record<GroupKey, Conversation[]> = { today: [], yesterday: [], week: [], older: [] };
  for (const c of list) {
    const key: GroupKey =
      c.updatedAt >= startOfToday
        ? "today"
        : c.updatedAt >= startOfToday - DAY_MS
          ? "yesterday"
          : c.updatedAt >= startOfToday - 7 * DAY_MS
            ? "week"
            : "older";
    groups[key].push(c);
  }
  return (Object.entries(groups) as [GroupKey, Conversation[]][]).filter(([, items]) => items.length > 0);
}

interface ItemProps {
  conversation: Conversation;
  href: string;
  active: boolean;
  dict: ChatDict;
  onOpen: () => void;
  onRename: (title: string) => void;
  onDelete: () => void;
}

function ConversationItem({ conversation, href, active, dict, onOpen, onRename, onDelete }: ItemProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // Close the menu on outside click or Escape (and give focus back).
  useEffect(() => {
    if (!menuOpen) return;
    const onPointer = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node) && !triggerRef.current?.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMenuOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    menuRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  if (editing) {
    return (
      <input
        autoFocus
        defaultValue={conversation.title}
        aria-label={dict.rename}
        onFocus={(e) => e.currentTarget.select()}
        onBlur={(e) => {
          onRename(e.currentTarget.value);
          setEditing(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") setEditing(false);
        }}
        className="w-full rounded-lg border border-accent bg-field px-3 py-2 text-[14px] text-ink outline-none"
      />
    );
  }

  return (
    <div className={cn("group relative flex items-center rounded-lg", active ? "bg-hairline/60" : "hover:bg-hairline/40")}>
      <a
        href={href}
        onClick={(e) => {
          // Plain clicks switch in place; modified clicks (new tab, etc.) use the real URL.
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
          e.preventDefault();
          onOpen();
        }}
        aria-current={active ? "page" : undefined}
        className="min-w-0 flex-1 truncate px-3 py-2 text-[14px] text-ink"
      >
        {conversation.title}
      </a>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        aria-label={format(dict.options, { title: conversation.title })}
        onClick={() => setMenuOpen((o) => !o)}
        className={cn(
          "mr-1 flex size-7 items-center justify-center rounded-md text-ink-secondary hover:text-ink focus-visible:opacity-100",
          menuOpen || active ? "opacity-100" : "opacity-100 md:opacity-0 md:group-hover:opacity-100",
        )}
      >
        <MoreIcon />
      </button>
      {menuOpen && (
        <div
          ref={menuRef}
          role="menu"
          className="absolute top-full right-0 z-30 mt-1 w-44 rounded-xl border border-hairline bg-field p-1 shadow-lg"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenuOpen(false);
              setEditing(true);
            }}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[14px] text-ink hover:bg-canvas-alt"
          >
            <PencilIcon />
            {dict.rename}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenuOpen(false);
              if (window.confirm(format(dict.deleteConfirm, { title: conversation.title }))) onDelete();
            }}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[14px] text-danger hover:bg-canvas-alt"
          >
            <TrashIcon />
            {dict.delete}
          </button>
        </div>
      )}
    </div>
  );
}

interface ChatSidebarProps {
  lang: Locale;
  dict: ChatDict;
  languageLabel: string;
  pathname: string | null;
  list: Conversation[] | null;
  activeId: string | null;
  onNewChat: () => void;
  onOpen: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export function ChatSidebar({
  lang,
  dict,
  languageLabel,
  pathname,
  list,
  activeId,
  onNewChat,
  onOpen,
  onRename,
  onDelete,
  onClose,
}: ChatSidebarProps) {
  return (
    <div className="flex h-full w-[272px] flex-col bg-canvas-alt">
      <div className="flex items-center justify-between px-3 pt-3 pb-2">
        <button
          type="button"
          onClick={onClose}
          aria-label={dict.closeSidebar}
          title={dict.closeSidebar}
          className="flex size-9 items-center justify-center rounded-lg text-ink-secondary transition hover:bg-hairline/50 hover:text-ink"
        >
          <SidebarIcon />
        </button>
        <button
          type="button"
          onClick={onNewChat}
          aria-label={dict.newChat}
          title={dict.newChat}
          className="flex size-9 items-center justify-center rounded-lg text-ink-secondary transition hover:bg-hairline/50 hover:text-ink"
        >
          <NewChatIcon />
        </button>
      </div>

      <button
        type="button"
        onClick={onNewChat}
        className="mx-3 mb-3 flex items-center gap-2 rounded-lg px-3 py-2 text-[14px] font-medium text-ink transition hover:bg-hairline/50"
      >
        <NewChatIcon />
        {dict.newChat}
      </button>

      <nav aria-label={dict.history} className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
        {list && list.length === 0 && <p className="px-3 py-2 text-fine text-ink-secondary">{dict.emptyHistory}</p>}
        {list &&
          groupByDate(list).map(([group, items]) => (
            <section key={group} className="mb-4">
              <h2 className="px-3 pt-2 pb-1 text-[12px] font-semibold text-ink-secondary">{dict.groups[group]}</h2>
              <ul className="flex flex-col gap-0.5">
                {items.map((c) => (
                  <li key={c.id}>
                    <ConversationItem
                      conversation={c}
                      href={`/${lang}/chat/${c.id}`}
                      active={c.id === activeId}
                      dict={dict}
                      onOpen={() => onOpen(c.id)}
                      onRename={(title) => onRename(c.id, title)}
                      onDelete={() => onDelete(c.id)}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))}
      </nav>

      <div className="flex items-center justify-between gap-2 border-t border-hairline px-4 py-3 text-fine">
        <a href={`/${lang}`} className="flex items-center gap-1.5 text-ink-secondary transition hover:text-ink">
          <ArrowLeftIcon />
          {dict.backHome}
        </a>
        {/* Not <LocaleList>: its usePathname() would make this route dynamic (see lib/chat/location.ts). */}
        <ul aria-label={languageLabel} className="flex gap-3 text-ink-secondary">
          {locales.map((locale) => (
            <li key={locale}>
              {locale === lang ? (
                <span aria-current="true" className="font-semibold text-ink">
                  {localeNames[locale]}
                </span>
              ) : (
                <a
                  href={localizedPath(pathname ?? `/${lang}/chat`, locale)}
                  hrefLang={locale}
                  lang={locale}
                  onClick={() => rememberLocale(locale)}
                  className="hover:text-ink hover:underline"
                >
                  {localeNames[locale]}
                </a>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
