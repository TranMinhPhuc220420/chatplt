/**
 * Links that open the chat with a question already in the message box
 * (`/{lang}/chat?q=…`). ChatThread reads `q` once, then removes it from the URL.
 */

/** Longest question taken from `?q=`; anything longer is cut. */
export const MAX_PREFILL_CHARS = 500;

export function chatHref(lang: string, question?: string): string {
  const q = question?.trim().slice(0, MAX_PREFILL_CHARS);
  return q ? `/${lang}/chat?q=${encodeURIComponent(q)}` : `/${lang}/chat`;
}
