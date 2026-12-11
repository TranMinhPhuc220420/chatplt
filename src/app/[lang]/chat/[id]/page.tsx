// Conversation ids live in the browser (localStorage) for now, so the server
// can't validate them; ChatApp reads the id from the URL client-side and shows
// a "not found" state itself. Params are intentionally not read anywhere on
// this route (layouts use `next/root-params` for `lang`), so it prerenders to a
// complete static shell. That matters on Cloudflare: OpenNext can't yet
// "resume" a partially prerendered route at request time.
export default function ConversationPage() {
  return null;
}
