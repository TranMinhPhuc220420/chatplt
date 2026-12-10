"use client";

import { useSyncExternalStore } from "react";
import type { ChatMessage, Conversation } from "./types";

/**
 * Conversation history in localStorage. It is a stand-in until the backend
 * owns persistence, so the API mirrors what a server store would need
 * (list / get / upsert / rename / remove) and can be swapped later.
 */

const STORAGE_KEY = "chat:conversations:v1";
const MAX_CONVERSATIONS = 100;

type Listener = () => void;
const listeners = new Set<Listener>();
let cache: Conversation[] | null = null;

function read(): Conversation[] {
  if (cache) return cache;
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    cache = Array.isArray(parsed) ? (parsed as Conversation[]) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(next: Conversation[]) {
  cache = [...next].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, MAX_CONVERSATIONS);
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
export function useConversations(): Conversation[] | null {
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
    const next: Conversation = existing
      ? { ...existing, messages: stripFileData(messages), updatedAt: now }
      : { id, title: fallbackTitle, createdAt: now, updatedAt: now, messages: stripFileData(messages) };
    write([next, ...list.filter((c) => c.id !== id)]);
  },
  rename(id: string, title: string) {
    const trimmed = title.trim();
    if (!trimmed) return;
    write(read().map((c) => (c.id === id ? { ...c, title: trimmed } : c)));
  },
  remove(id: string) {
    write(read().filter((c) => c.id !== id));
  },
};
