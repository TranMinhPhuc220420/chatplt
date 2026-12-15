"use client";

import { useSyncExternalStore } from "react";
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from "@/components/liquid-glass/glass-dialog";
import type { Dictionary } from "@/i18n/dictionaries/en";

type ChatDict = Dictionary["chat"];
type ShortcutKey = keyof ChatDict["shell"]["shortcutList"];

const noop = () => () => {};

function detectApple(): boolean {
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  return /mac|iphone|ipad|ipod/i.test(nav.userAgentData?.platform || nav.platform || nav.userAgent);
}

/**
 * Whether shortcuts use ⌘ (Apple platforms) or Ctrl. Client-only: the route is
 * prerendered, so the server (and the first render) say "Ctrl".
 */
export function useIsApple(): boolean {
  return useSyncExternalStore(noop, detectApple, () => false);
}

/** "mod" is ⌘ on Apple platforms and Ctrl elsewhere. */
const SHORTCUTS: [ShortcutKey, string[]][] = [
  ["newChat", ["mod", "Shift", "O"]],
  ["search", ["mod", "K"]],
  ["focusComposer", ["/"]],
  ["send", ["Enter"]],
  ["newline", ["Shift", "Enter"]],
  ["stop", ["Esc"]],
  ["shortcuts", ["mod", "/"]],
];

const APPLE_KEYS: Record<string, string> = { mod: "⌘", Shift: "⇧", Enter: "↩", Esc: "esc" };

/** The label of a key combination, e.g. "⌘K" or "Ctrl+K" (for titles and aria). */
export function shortcutLabel(keys: string[], apple: boolean): string {
  return apple ? keys.map((k) => APPLE_KEYS[k] ?? k).join("") : keys.map((k) => (k === "mod" ? "Ctrl" : k)).join("+");
}

/** The aria-keyshortcuts value of a key combination, e.g. "Control+K". */
export function shortcutAria(keys: string[], apple: boolean): string {
  return keys.map((k) => (k === "mod" ? (apple ? "Meta" : "Control") : k === "Esc" ? "Escape" : k)).join("+");
}

/** Tooltip label and aria-keyshortcuts for GlassIconButton's `shortcut`. */
export function shortcutHint(keys: string[], apple: boolean) {
  return { label: shortcutLabel(keys, apple), aria: shortcutAria(keys, apple) };
}

interface ShortcutsDialogProps {
  dict: ChatDict;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ShortcutsDialog({ dict, open, onOpenChange }: ShortcutsDialogProps) {
  const apple = useIsApple();
  return (
    <GlassDialog open={open} onOpenChange={onOpenChange}>
      <GlassDialogContent className="w-[min(24rem,calc(100%-2rem))]">
        <GlassDialogTitle>{dict.shell.shortcuts}</GlassDialogTitle>
        <GlassDialogDescription>{dict.shell.shortcutsBody}</GlassDialogDescription>
        <dl className="flex flex-col gap-1">
          {SHORTCUTS.map(([key, keys]) => (
            <div key={key} className="flex min-h-9 items-center justify-between gap-4 text-[15px]">
              <dt className="min-w-0">{dict.shell.shortcutList[key]}</dt>
              <dd className="flex shrink-0 items-center gap-1">
                <span className="sr-only">{shortcutLabel(keys, apple)}</span>
                {keys.map((k) => (
                  <kbd
                    key={k}
                    aria-hidden
                    className="inline-flex h-7 min-w-7 items-center justify-center rounded-lg bg-current/10 px-2 font-sans text-[13px] font-semibold"
                  >
                    {k === "mod" ? (apple ? "⌘" : "Ctrl") : apple ? (APPLE_KEYS[k] ?? k) : k}
                  </kbd>
                ))}
              </dd>
            </div>
          ))}
        </dl>
        <GlassDialogFooter>
          <GlassDialogClose variant="solid">{dict.shell.close}</GlassDialogClose>
        </GlassDialogFooter>
      </GlassDialogContent>
    </GlassDialog>
  );
}
