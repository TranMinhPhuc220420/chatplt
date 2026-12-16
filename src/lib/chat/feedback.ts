"use client";

import { useSyncExternalStore } from "react";

/**
 * 👍/👎 on assistant answers, kept in localStorage per message id.
 *
 * Reporting is a seam for the chat backend: `reportFeedback` is a no-op until
 * the backend exposes an endpoint (proposed: POST /feedback with
 * `{ messageId, rating, question, answer, locale }`). Swap its body then; the
 * UI and the local state stay as they are.
 */

export type Rating = "up" | "down";

export interface FeedbackReport {
  messageId: string;
  rating: Rating | null;
  /** The user message the answer replied to. */
  question: string;
  answer: string;
  locale: string;
}

const STORAGE_KEY = "chat:feedback:v1";
/** Ratings are tiny, but chats come and go: keep only the most recent ones. */
const MAX_ENTRIES = 500;

type Store = Record<string, Rating>;
type Listener = () => void;
const listeners = new Set<Listener>();
let cache: Store | null = null;

function read(): Store {
  if (cache) return cache;
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    cache = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Store) : {};
  } catch {
    cache = {};
  }
  return cache;
}

function write(next: Store) {
  // Insertion order is age order: drop the oldest beyond the cap.
  const entries = Object.entries(next);
  cache = Object.fromEntries(entries.slice(Math.max(0, entries.length - MAX_ENTRIES)));
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
  } catch {
    // Quota exceeded or storage disabled: keep the in-memory copy for this tab.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: Listener) {
  listeners.add(listener);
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

/** The rating for one message; `null` when unrated or before hydration. */
export function useFeedback(messageId: string): Rating | null {
  return useSyncExternalStore(
    subscribe,
    () => read()[messageId] ?? null,
    () => null,
  );
}

/** Send a rating to the backend. No-op until the backend has an endpoint (see above). */
async function reportFeedback(report: FeedbackReport): Promise<void> {
  void report;
}

/** Rate an answer; the same rating again (or `null`) clears it. */
export function rate(report: FeedbackReport) {
  const { [report.messageId]: previous, ...rest } = read();
  const rating = report.rating && report.rating !== previous ? report.rating : null;
  write(rating ? { ...rest, [report.messageId]: rating } : rest);
  reportFeedback({ ...report, rating }).catch((error: unknown) => {
    console.warn("[chat] feedback not sent:", error);
  });
}
