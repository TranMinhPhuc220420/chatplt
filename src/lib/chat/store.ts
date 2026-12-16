"use client";

import { useSyncExternalStore } from "react";
import type { ChatMessage, Conversation, FeedbackRating } from "./types";

/**
 * Conversation history in localStorage. It is a stand-in until the backend
 * owns persistence, so the API mirrors what a server store would need
 * (list / get / upsert / rename / remove) and can be swapped later.
 */

const STORAGE_KEY = "chat:conversations:v1";
const MAX_CONVERSATIONS = 100;

/**
 * A stored conversation. Optional fields, so entries saved before they existed still read.
 * `feedback` maps assistant message ids to the reader's 👍 / 👎.
 */
export type StoredConversation = Conversation & { pinned?: boolean; feedback?: Record<string, FeedbackRating> };

/** Ratings whose message is still in the conversation (regenerating or editing replaces answers). */
function keepFeedback(feedback: StoredConversation["feedback"], messages: ChatMessage[]) {
  if (!feedback) return undefined;
  const ids = new Set(messages.map((m) => m.id));
  const kept = Object.entries(feedback).filter(([id]) => ids.has(id));
  return kept.length > 0 ? Object.fromEntries(kept) : undefined;
}

type Listener = () => void;
const listeners = new Set<Listener>();
let cache: StoredConversation[] | null = null;

function read(): StoredConversation[] {
  if (cache) return cache;
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    cache = Array.isArray(parsed) ? (parsed as StoredConversation[]) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(next: StoredConversation[]) {
  const sorted = [...next].sort((a, b) => b.updatedAt - a.updatedAt);
  // The cap drops the oldest unpinned chats first: a pin is a promise to keep it.
  const pinned = sorted.filter((c) => c.pinned).length;
  let unpinnedLeft = Math.max(0, MAX_CONVERSATIONS - pinned);
  cache = sorted.filter((c) => c.pinned || unpinnedLeft-- > 0);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Quota exceeded or storage disabled: keep the in-memory copy for this tab.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: Listener) {
  listeners.add(listener);
  // Other tabs: drop the cache so the next read picks up their changes.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY) return;
    cache = null;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** `null` until hydrated on the client, so the server and first render agree. */
export function useConversations(): StoredConversation[] | null {
  return useSyncExternalStore(subscribe, read, () => null);
}

/** File parts carry data URLs; keep their names but don't persist the bytes. */
function stripFileData(messages: ChatMessage[]): ChatMessage[] {
  return messages.map((m) => ({
    ...m,
    parts: m.parts.map((p) => (p.type === "file" ? { ...p, url: "" } : p)),
  }));
}

export function titleFrom(text: string): string {
  const oneLine = text.replace(/\s+/g, " ").trim();
  return oneLine.length > 48 ? `${oneLine.slice(0, 47)}…` : oneLine || "…";
}

export const conversations = {
  get(id: string) {
    return read().find((c) => c.id === id);
  },
  /** Create the conversation if needed, then replace its messages. */
  save(id: string, messages: ChatMessage[], fallbackTitle: string) {
    const now = Date.now();
    const list = read();
    const existing = list.find((c) => c.id === id);
    const stripped = stripFileData(messages);
    // Opening a chat saves it once as it settles; with nothing new, don't move it
    // to the top of the history as if it had just been used.
    if (existing && JSON.stringify(existing.messages) === JSON.stringify(stripped)) return;
    const next: StoredConversation = existing
      ? { ...existing, messages: stripped, feedback: keepFeedback(existing.feedback, stripped), updatedAt: now }
      : { id, title: fallbackTitle, createdAt: now, updatedAt: now, messages: stripped };
    write([next, ...list.filter((c) => c.id !== id)]);
  },
  rename(id: string, title: string) {
    const trimmed = title.trim();
    if (!trimmed) return;
    write(read().map((c) => (c.id === id ? { ...c, title: trimmed } : c)));
  },
  /** Pinned chats sit in their own group at the top of the sidebar. */
  setPinned(id: string, pinned: boolean) {
    // Not a change to the chat itself: keep `updatedAt`, so it returns to its place when unpinned.
    write(read().map((c) => (c.id === id ? { ...c, pinned: pinned || undefined } : c)));
  },
  /** Rate an assistant answer, or clear its rating with `null`. Like pins, not a change to the chat: `updatedAt` stays. */
  setFeedback(id: string, messageId: string, rating: FeedbackRating | null) {
    const list = read();
    const existing = list.find((c) => c.id === id);
    if (!existing?.messages.some((m) => m.id === messageId && m.role === "assistant")) return;
    const feedback = { ...existing.feedback };
    if (rating) feedback[messageId] = rating;
    else delete feedback[messageId];
    const next = { ...existing, feedback: Object.keys(feedback).length > 0 ? feedback : undefined };
    write(list.map((c) => (c.id === id ? next : c)));
  },
  remove(id: string) {
    write(read().filter((c) => c.id !== id));
  },
};
