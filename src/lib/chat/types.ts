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
  /**
   * Files from the last message the backend skipped or used only in part. Sent
   * only when there are any. `reason` is a stable code for the UI to translate.
   */
  attachments: {
    files: {
      filename: string;
      reason:
        | "unsupported_type"
        | "not_inline"
        | "too_large"
        | "total_too_large"
        | "conversion_failed"
        | "text_limit"
        | "truncated";
    }[];
  };
};

export type ChatMessage = UIMessage<ChatMetadata, ChatDataParts>;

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
