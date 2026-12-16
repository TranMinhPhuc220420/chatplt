import type { UIMessage } from "ai";

/** Per-message metadata sent by the backend in `start` / `finish` chunks. */
export interface ChatMetadata {
  model?: string;
  createdAt?: number;
}

/**
 * Custom `data-*` parts. `retrieval` reports the RAG search step; the backend
 * writes it twice with the same id ("searching" → "done") and the client
 * reconciles it in place.
 */
// A type alias (not an interface) so it satisfies AI SDK's `UIDataTypes` index signature.
export type ChatDataParts = {
  retrieval: {
    status: "searching" | "done";
    query: string;
    count?: number;
  };
};

export type ChatMessage = UIMessage<ChatMetadata, ChatDataParts>;

/** A reader's verdict on one assistant answer (👍 / 👎). */
export type FeedbackRating = "up" | "down";

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
}

/** Body fields sent with every request, on top of `{ id, messages, trigger }`. */
export interface ChatRequestBody {
  model: string;
  locale: string;
}
