/**
 * Links that open the chat with a question already typed in the composer:
 * `/{lang}/chat?q=…`. The chat reads `q` on the client (the route stays
 * static), fills the composer and drops `q` from the URL. Nothing is sent
 * until the visitor presses Send.
 *
 * Free of imports so `node --test` can load it.
 */

export const PROMPT_PARAM = "q";
/** Longer prefills are cut: a link should carry a question, not a document. */
export const MAX_PROMPT_CHARS = 1000;

export function chatPromptHref(lang: string, prompt: string): string {
  return `/${lang}/chat?${PROMPT_PARAM}=${encodeURIComponent(prompt.slice(0, MAX_PROMPT_CHARS))}`;
}

/** The prefill in a `location.search` string, or `null` when there is none. */
export function readPromptParam(search: string): string | null {
  const value = new URLSearchParams(search).get(PROMPT_PARAM)?.trim();
  return value ? value.slice(0, MAX_PROMPT_CHARS) : null;
}

/** `url` (path + search + hash) without the prefill parameter. */
export function withoutPromptParam(url: URL): string {
  const next = new URL(url);
  next.searchParams.delete(PROMPT_PARAM);
  return `${next.pathname}${next.search}${next.hash}`;
}
