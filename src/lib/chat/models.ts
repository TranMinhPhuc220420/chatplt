/**
 * Every model the app knows. `id` is an app-level alias: the backend maps it
 * to a concrete provider model id (which changes far more often than the UI).
 */
const allChatModels = [
  { id: "claude", label: "Claude", provider: "Anthropic" },
  { id: "gemini", label: "Gemini", provider: "Google" },
  { id: "gpt", label: "GPT", provider: "OpenAI" },
] as const;

export type ChatModelId = (typeof allChatModels)[number]["id"];
export type ChatModel = (typeof allChatModels)[number];

/**
 * Models offered in the picker: NEXT_PUBLIC_CHAT_MODELS (comma list, e.g.
 * "gemini") keeps it in step with the backend's ENABLED_MODELS. Unset, or a
 * list that matches nothing, offers all of them. Inlined at build time.
 */
const enabledIds = (process.env.NEXT_PUBLIC_CHAT_MODELS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
const enabledModels = allChatModels.filter((m) => enabledIds.includes(m.id));
export const chatModels: readonly ChatModel[] = enabledModels.length ? enabledModels : allChatModels;

/** The first enabled model. A remembered choice that is no longer enabled resets to it. */
export const defaultChatModel: ChatModelId = chatModels[0]!.id;

export function isChatModel(value: unknown): value is ChatModelId {
  return chatModels.some((m) => m.id === value);
}

/**
 * Where the client sends chat requests. Defaults to the built-in mock route;
 * point it at the RAG backend (e.g. FastAPI) once it speaks the AI SDK UI
 * message stream protocol.
 */
export const chatApiUrl = process.env.NEXT_PUBLIC_CHAT_API_URL || "/api/chat";
