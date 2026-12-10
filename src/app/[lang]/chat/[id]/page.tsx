// Conversation ids live in the browser (localStorage) for now, so the server
// can't validate them; ChatApp reads the id from the URL and shows a
// "not found" state itself. Params are intentionally not read here, which
// keeps this route a static shell under Cache Components.
export default function ConversationPage() {
  return null;
}
