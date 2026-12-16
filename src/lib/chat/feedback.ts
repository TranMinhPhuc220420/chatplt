"use client";

import { conversations } from "./store";
import type { FeedbackRating } from "./types";

/** One 👍 / 👎 on an assistant answer. `rating: null` takes a rating back. */
export interface FeedbackEvent {
  conversationId: string;
  messageId: string;
  rating: FeedbackRating | null;
  /** The model that wrote the answer, when the backend reported it (`metadata.model`). */
  model?: string;
  locale: string;
}

/** Where ratings go besides this device. Swap in an HTTP adapter once the backend has an endpoint. */
export interface FeedbackAdapter {
  send(event: FeedbackEvent): Promise<void>;
}

/**
 * The default until the backend settles `POST /feedback`: ratings stay in the
 * local history only. The replacement should `fetch` with `keepalive: true`
 * (a rating right before leaving the page still arrives) and send the event as
 * JSON; `null` ratings must reach the server too, so a 👍 can be taken back.
 */
export const noopFeedbackAdapter: FeedbackAdapter = { send: async () => {} };

let adapter: FeedbackAdapter = noopFeedbackAdapter;

export function setFeedbackAdapter(next: FeedbackAdapter) {
  adapter = next;
}

/** Fired on `window` for every rating (analytics, tests). `detail` is a FeedbackEvent. */
export const FEEDBACK_EVENT = "chat:feedback";

/** Saves the rating with the conversation, announces it and hands it to the adapter. */
export function recordFeedback(event: FeedbackEvent) {
  conversations.setFeedback(event.conversationId, event.messageId, event.rating);
  window.dispatchEvent(new CustomEvent<FeedbackEvent>(FEEDBACK_EVENT, { detail: event }));
  // The local copy is the source of truth for the UI; a failed upload must not undo it.
  adapter.send(event).catch((error: unknown) => console.warn("Feedback was not sent", error));
}
