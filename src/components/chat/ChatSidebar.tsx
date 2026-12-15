"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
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
  GlassDropdownMenuSeparator,
  GlassDropdownMenuTrigger,
} from "@/components/liquid-glass/glass-dropdown-menu";
import { localeNames, locales, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { format } from "@/i18n/format";
import { cn } from "@/lib/cn";
import type { StoredConversation as Conversation } from "@/lib/chat/store";
import { GlassIconButton } from "./GlassIconButton";
import { ArrowLeftIcon, CloseIcon, MoreIcon, NewChatIcon, PencilIcon, SearchIcon, SidebarIcon, TrashIcon } from "./icons";
import { DownloadIcon, LinkIcon, PinIcon, UnpinIcon } from "./shell-icons";
import { shortcutHint, useIsApple } from "./ShortcutsDialog";

type ChatDict = Dictionary["chat"];
type GroupKey = keyof ChatDict["groups"] | "pinned";

const DAY_MS = 86_400_000;

/** The id of the sidebar's search field, focused by Ctrl/⌘+K (see ChatApp). */
export const CHAT_SEARCH_ID = "chat-search";

/** Pinned chats first, then the rest by date. */
function groupByDate(list: Conversation[]): [GroupKey, Conversation[]][] {
  const startOfToday = new Date().setHours(0, 0, 0, 0);
  const groups: Record<GroupKey, Conversation[]> = { pinned: [], today: [], yesterday: [], week: [], older: [] };
  for (const c of list) {
    const key: GroupKey = c.pinned
      ? "pinned"
      : c.updatedAt >= startOfToday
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
  onTogglePin: () => void;
  onCopyLink: () => void;
  onExport: () => void;
  /** Ask to delete: the sidebar confirms in a dialog. */
  onDelete: () => void;
}

function ConversationItem({
  conversation,
  href,
  active,
  dict,
  onOpen,
  onRename,
  onTogglePin,
  onCopyLink,
  onExport,
  onDelete,
}: ItemProps) {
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
        className="h-9 w-full min-w-0 rounded-lg border border-accent bg-field px-3 text-[14px] text-ink outline-none"
      />
    );
  }

  return (
    <div
      className={cn(
        "group relative flex h-9 min-w-0 items-center rounded-lg transition-colors",
        active ? "bg-hairline/60" : "hover:bg-hairline/35",
      )}
    >
      <a
        href={href}
        onClick={(e) => {
          // Plain clicks switch in place; modified clicks (new tab, etc.) use the real URL.
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
          e.preventDefault();
          onOpen();
        }}
        aria-current={active ? "page" : undefined}
        title={conversation.title}
        className={cn(
          "min-w-0 flex-1 truncate rounded-lg px-3 py-2 text-[14px] outline-none focus-visible:ring-2 focus-visible:ring-accent",
          active ? "font-medium text-ink" : "text-ink/85",
        )}
      >
        {conversation.title}
      </a>
      {/* Keyboard, focus return, outside press and ARIA come from the kit (UI SDK). */}
      <GlassDropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
        <GlassDropdownMenuTrigger
          aria-label={format(dict.options, { title: conversation.title })}
          className={cn(
            "mr-0.5 !size-7 shrink-0 !px-0 focus-visible:opacity-100",
            menuOpen || active
              ? "opacity-100"
              : "opacity-100 md:pointer-events-none md:opacity-0 md:group-focus-within:pointer-events-auto md:group-focus-within:opacity-100 md:group-hover:pointer-events-auto md:group-hover:opacity-100",
          )}
        >
          <MoreIcon />
        </GlassDropdownMenuTrigger>
        <GlassDropdownMenuContent align="end" className="w-56">
          <GlassDropdownMenuItem onSelect={onTogglePin}>
            {conversation.pinned ? <UnpinIcon /> : <PinIcon />}
            {conversation.pinned ? dict.shell.unpin : dict.shell.pin}
          </GlassDropdownMenuItem>
          {/* Rename swaps the row for an input that takes focus itself. */}
          <GlassDropdownMenuItem onSelect={() => setEditing(true)}>
            <PencilIcon />
            {dict.rename}
          </GlassDropdownMenuItem>
          <GlassDropdownMenuItem onSelect={onCopyLink}>
            <LinkIcon />
            {dict.shell.copyLink}
          </GlassDropdownMenuItem>
          <GlassDropdownMenuItem onSelect={onExport}>
            <DownloadIcon />
            {dict.shell.exportMarkdown}
          </GlassDropdownMenuItem>
          <GlassDropdownMenuSeparator />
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
  /** Whether the sidebar is on screen (open drawer, or expanded on desktop). */
  visible: boolean;
  onNewChat: () => void;
  onOpen: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onTogglePin: (conversation: Conversation) => void;
  onCopyLink: (id: string) => void;
  onExport: (conversation: Conversation) => void;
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
  visible,
  onNewChat,
  onOpen,
  onRename,
  onTogglePin,
  onCopyLink,
  onExport,
  onDelete,
  onClose,
}: ChatSidebarProps) {
  // The conversation waiting for a delete confirmation, if any.
  const [pending, setPending] = useState<Conversation | null>(null);
  const [query, setQuery] = useState("");
  const searchShortcut = shortcutHint(["mod", "K"], useIsApple());
  const deferredQuery = useDeferredValue(query.trim().toLocaleLowerCase());

  const groups = useMemo(() => {
    if (!list) return null;
    const matches = deferredQuery ? list.filter((c) => c.title.toLocaleLowerCase().includes(deferredQuery)) : list;
    return groupByDate(matches);
  }, [list, deferredQuery]);

  // Keep the open chat in view: after switching, after a reload deep in the list,
  // when the sidebar opens, and when the chat moves (a new message, a pin).
  const navRef = useRef<HTMLElement>(null);
  const activeIndex = list && activeId ? list.findIndex((c) => c.id === activeId) : -1;
  const activePinned = activeIndex >= 0 && Boolean(list?.[activeIndex]?.pinned);
  useEffect(() => {
    if (!visible || activeIndex < 0) return;
    navRef.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest" });
  }, [activeId, visible, activeIndex, activePinned]);

  return (
    // 272px everywhere (ChatApp collapses it by that width); narrower phones get 85vw.
    <div className="flex h-full w-[min(272px,85vw)] flex-col border-r border-hairline/60 bg-canvas-alt">
      <div className="flex items-center gap-2 px-3 pt-3">
        <GlassIconButton label={dict.closeSidebar} onClick={onClose}>
          <SidebarIcon />
        </GlassIconButton>
        <GlassButton
          material="tinted"
          icon={<NewChatIcon />}
          iconPosition="start"
          onClick={onNewChat}
          className="min-w-0 flex-1 bg-field text-ink"
        >
          {dict.newChat}
        </GlassButton>
      </div>

      {list && list.length > 0 && (
        <div role="search" className="px-3 pt-3">
          <label className="relative flex items-center">
            <span className="sr-only">{dict.search}</span>
            <span className="pointer-events-none absolute left-3 text-ink-tertiary">
              <SearchIcon />
            </span>
            <input
              id={CHAT_SEARCH_ID}
              type="search"
              aria-keyshortcuts={searchShortcut.aria}
              value={query}
              onChange={(e) => setQuery(e.currentTarget.value)}
              onKeyDown={(e) => e.key === "Escape" && query && (e.stopPropagation(), setQuery(""))}
              placeholder={dict.search}
              className="h-9 w-full min-w-0 rounded-lg border border-hairline/70 bg-field pr-8 pl-9 text-[14px] text-ink outline-none placeholder:text-ink-tertiary focus:border-accent [&::-webkit-search-cancel-button]:hidden"
            />
            {/* Desktop hint for the shortcut, while the field is empty. */}
            {!query && (
              <kbd
                aria-hidden
                className="pointer-events-none absolute right-2 rounded-md border border-hairline/70 px-1.5 font-sans text-[11px] leading-5 text-ink-tertiary max-md:hidden"
              >
                {searchShortcut.label}
              </kbd>
            )}
            {query && (
              <button
                type="button"
                aria-label={dict.cancel}
                onClick={() => setQuery("")}
                className="absolute right-1.5 flex size-6 items-center justify-center rounded-md text-ink-tertiary hover:bg-hairline/50 hover:text-ink [&_svg]:size-4"
              >
                <CloseIcon />
              </button>
            )}
          </label>
        </div>
      )}

      {/*
        overflow-x-hidden: the glass buttons paint their canvas a little past their
        box (refraction and shadow). With only overflow-y set, the browser computes
        overflow-x as auto too, and that bleed turned into a horizontal scrollbar.
      */}
      <nav
        ref={navRef}
        aria-label={dict.history}
        className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-3 pt-2 pb-4"
      >
        {list && list.length === 0 && <p className="px-3 py-2 text-fine text-ink-secondary">{dict.emptyHistory}</p>}
        {groups && groups.length === 0 && list && list.length > 0 && (
          <p className="px-3 py-2 text-fine text-ink-secondary">{format(dict.noResults, { query: query.trim() })}</p>
        )}
        {groups?.map(([group, items]) => (
          <section key={group} className="mb-3">
            <h2 className="sticky top-0 z-10 -mx-3 bg-canvas-alt px-6 pt-3 pb-1.5 text-[12px] font-semibold text-ink-secondary">
              {group === "pinned" ? dict.shell.pinned : dict.groups[group]}
            </h2>
            <ul className="flex flex-col gap-0.5">
              {items.map((c) => (
                // Scroll margin: the sticky group heading must not cover the row scrolled to.
                <li key={c.id} className="min-w-0 scroll-mt-10 scroll-mb-2">
                  <ConversationItem
                    conversation={c}
                    href={`/${lang}/chat/${c.id}`}
                    active={c.id === activeId}
                    dict={dict}
                    onOpen={() => onOpen(c.id)}
                    onRename={(title) => onRename(c.id, title)}
                    onTogglePin={() => onTogglePin(c)}
                    onCopyLink={() => onCopyLink(c.id)}
                    onExport={() => onExport(c)}
                    onDelete={() => setPending(c)}
                  />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>

      <div className="flex min-w-0 items-center justify-between gap-2 border-t border-hairline/60 px-4 py-3 text-fine">
        <a href={`/${lang}`} className="flex min-w-0 items-center gap-1.5 truncate text-ink-secondary transition hover:text-ink">
          <ArrowLeftIcon />
          {dict.backHome}
        </a>
        {/* Not <LocaleList>: its usePathname() would make this route dynamic (see lib/chat/location.ts). */}
        <ul aria-label={languageLabel} className="flex shrink-0 gap-3 text-ink-secondary">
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
