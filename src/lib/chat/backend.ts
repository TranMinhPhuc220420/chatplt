import { getCloudflareContext } from "@opennextjs/cloudflare";
import { resolveChatMode, type ChatMode } from "./mode";
import type { ChatMessage } from "./types";

/** The `chatplt-backend` Worker, reached through a Service Binding (see wrangler.jsonc). */
export type ChatBackend = { fetch(input: Request | string, init?: RequestInit): Promise<Response> };

declare global {
  interface CloudflareEnv {
    CHAT_BACKEND?: ChatBackend;
    /** "1" serves the mock even on Cloudflare (PR previews, `npm run preview`). */
    CHAT_MOCK?: string;
  }
}

/** How /api/chat answers here: the backend, the mock, or an error (see `resolveChatMode`). */
export function getChatMode(): ChatMode<ChatBackend> {
  let cloudflareEnv: CloudflareEnv | null = null;
  try {
    // Sync mode only reads the context the Worker entry sets. Async mode would
    // start a local wrangler proxy when running on Node, which the mock path must not need.
    cloudflareEnv = getCloudflareContext().env;
  } catch {
    // No Cloudflare context: `next dev` or the standalone server used by e2e tests.
  }
  return resolveChatMode({ cloudflareEnv, processMock: process.env.CHAT_MOCK });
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
