import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { ChatMessage } from "./types";

/** The `chatplt-backend` Worker, reached through a Service Binding (see wrangler.jsonc). */
export type ChatBackend = { fetch(input: Request | string, init?: RequestInit): Promise<Response> };

declare global {
  interface CloudflareEnv {
    CHAT_BACKEND?: ChatBackend;
    /** "1" lets a deployment without the binding (e.g. a PR preview) serve the mock. */
    CHAT_MOCK?: string;
  }
}

export type ChatBackendResolution =
  | { kind: "backend"; backend: ChatBackend }
  | { kind: "mock" }
  /** Running on Cloudflare but the binding is missing: a misconfiguration, never mock real visitors. */
  | { kind: "missing" };

/**
 * Decides where /api/chat answers from:
 * - no Cloudflare context (`next dev`, the standalone server used by e2e) → the mock;
 * - Cloudflare with the CHAT_BACKEND binding → the backend;
 * - Cloudflare without it → the mock only when CHAT_MOCK=1, otherwise "missing" (an error).
 */
export function resolveChatBackend(): ChatBackendResolution {
  let env: CloudflareEnv;
  try {
    // Sync mode only reads the context the Worker entry sets. Async mode would
    // start a local wrangler proxy when running on Node, which the mock path must not need.
    env = getCloudflareContext().env;
  } catch {
    return { kind: "mock" };
  }
  if (env.CHAT_BACKEND) return { kind: "backend", backend: env.CHAT_BACKEND };
  return env.CHAT_MOCK === "1" ? { kind: "mock" } : { kind: "missing" };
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
