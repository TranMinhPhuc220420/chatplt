/**
 * Decides how /api/chat answers. Pure (no imports) so `node --test` can run it.
 *
 * - `backend`: on Cloudflare with the `CHAT_BACKEND` Service Binding.
 * - `mock`: no Cloudflare context (`next dev`, the standalone server used by e2e
 *   tests), or `CHAT_MOCK=1` (e.g. PR previews, `npm run preview` without the backend).
 * - `misconfigured`: on Cloudflare without the binding. This fails closed: the
 *   route answers with an error instead of silently serving fake answers in production.
 *
 * Not based on NODE_ENV: e2e tests run a production build.
 */
export type ChatMode<B> = { kind: "backend"; backend: B } | { kind: "mock" } | { kind: "misconfigured" };

export interface ChatModeInput<B> {
  /** The Cloudflare env, or null when there is no Cloudflare context. */
  cloudflareEnv: { CHAT_BACKEND?: B; CHAT_MOCK?: string } | null;
  /** `process.env.CHAT_MOCK` (Node, or Workers with nodejs_compat). */
  processMock?: string;
}

const isOn = (value: string | undefined) => value?.trim() === "1";

export function resolveChatMode<B>({ cloudflareEnv, processMock }: ChatModeInput<B>): ChatMode<B> {
  if (isOn(cloudflareEnv?.CHAT_MOCK) || isOn(processMock)) return { kind: "mock" };
  if (!cloudflareEnv) return { kind: "mock" };
  if (cloudflareEnv.CHAT_BACKEND) return { kind: "backend", backend: cloudflareEnv.CHAT_BACKEND };
  return { kind: "misconfigured" };
}
