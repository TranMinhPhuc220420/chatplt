import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { ChatMessage } from "./types";

/** The `chatplt-backend` Worker, reached through a Service Binding (see wrangler.jsonc). */
export type ChatBackend = { fetch(input: Request | string, init?: RequestInit): Promise<Response> };

declare global {
  interface CloudflareEnv {
    CHAT_BACKEND?: ChatBackend;
  }
}

/**
 * Returns the RAG backend binding, or null when it isn't configured or there is
 * no Cloudflare context (`next dev`, the standalone server used by e2e tests).
 */
export function getChatBackend(): ChatBackend | null {
  try {
    // Sync mode only reads the context the Worker entry sets. Async mode would
    // start a local wrangler proxy when running on Node, which the mock path must not need.
    const { env } = getCloudflareContext();
    return env.CHAT_BACKEND ?? null;
  } catch {
    return null;
  }
}

/**
 * The client resends every attachment with every turn. Only the newest user
 * message's files are useful to the backend, so older ones become a short
 * placeholder: the request stays small and the backend never re-reads them.
 */
export function stripOldAttachments(messages: ChatMessage[]): ChatMessage[] {
  let lastUser = -1;
  messages.forEach((m, i) => {
    if (m.role === "user") lastUser = i;
  });
  return messages.map((m, i) =>
    i === lastUser
      ? m
      : {
          ...m,
          parts: m.parts.map((p) =>
            p.type === "file" ? { type: "text" as const, text: `[attached: ${p.filename ?? "file"}]` } : p,
          ),
        },
  );
}
