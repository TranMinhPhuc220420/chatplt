"use client";

import { useState } from "react";
import { localizedPath, rememberLocale } from "@/components/i18n/LocaleSwitch";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from "@/components/liquid-glass/glass-dialog";
import {
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuTrigger,
} from "@/components/liquid-glass/glass-dropdown-menu";
import { localeNames, locales, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { format } from "@/i18n/format";
import { cn } from "@/lib/cn";
import type { Conversation } from "@/lib/chat/types";
import { GlassIconButton } from "./GlassIconButton";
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
  /** Ask to delete: the sidebar confirms in a dialog. */
  onDelete: () => void;
}

function ConversationItem({ conversation, href, active, dict, onOpen, onRename, onDelete }: ItemProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);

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
      {/* Keyboard, focus return, outside press and ARIA come from the kit (UI SDK). */}
      <GlassDropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <GlassDropdownMenuTrigger
          aria-label={format(dict.options, { title: conversation.title })}
          className={cn(
            "mr-1 !size-8 !px-0 focus-visible:opacity-100",
            menuOpen || active ? "opacity-100" : "opacity-100 md:opacity-0 md:group-hover:opacity-100",
          )}
        >
          <MoreIcon />
        </GlassDropdownMenuTrigger>
        <GlassDropdownMenuContent align="end" className="w-44">
          {/* Rename swaps the row for an input that takes focus itself. */}
          <GlassDropdownMenuItem onSelect={() => setEditing(true)}>
            <PencilIcon />
            {dict.rename}
          </GlassDropdownMenuItem>
          <GlassDropdownMenuItem destructive onSelect={onDelete}>
            <TrashIcon />
            {dict.delete}
          </GlassDropdownMenuItem>
        </GlassDropdownMenuContent>
      </GlassDropdownMenu>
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
  // The conversation waiting for a delete confirmation, if any.
  const [pending, setPending] = useState<Conversation | null>(null);

  return (
    <div className="flex h-full w-[272px] flex-col bg-canvas-alt">
      <div className="flex items-center gap-2 px-3 pt-3 pb-3">
        <GlassIconButton label={dict.closeSidebar} onClick={onClose}>
          <SidebarIcon />
        </GlassIconButton>
        <GlassButton
          material="tinted"
          icon={<NewChatIcon />}
          iconPosition="start"
          onClick={onNewChat}
          className="flex-1 bg-field text-ink"
        >
          {dict.newChat}
        </GlassButton>
      </div>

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
                      onDelete={() => setPending(c)}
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
      <GlassDialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <GlassDialogContent className="w-[min(20rem,calc(100%-2rem))]">
          <GlassDialogTitle>{dict.deleteTitle}</GlassDialogTitle>
          <GlassDialogDescription>{format(dict.deleteBody, { title: pending?.title ?? "" })}</GlassDialogDescription>
          <GlassDialogFooter>
            <GlassDialogClose>{dict.cancel}</GlassDialogClose>
            <GlassDialogClose variant="solid" onClick={() => pending && onDelete(pending.id)}>
              {dict.delete}
            </GlassDialogClose>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>
    </div>
  );
}
