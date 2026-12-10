/**
 * Models offered in the picker. `id` is an app-level alias: the backend maps it
 * to a concrete provider model id (which changes far more often than the UI).
 */
export const chatModels = [
  { id: "claude", label: "Claude", provider: "Anthropic" },
  { id: "gemini", label: "Gemini", provider: "Google" },
  { id: "gpt", label: "GPT", provider: "OpenAI" },
] as const;

export type ChatModelId = (typeof chatModels)[number]["id"];

export const defaultChatModel: ChatModelId = "claude";

export function isChatModel(value: unknown): value is ChatModelId {
  return chatModels.some((m) => m.id === value);
}

/**
 * Where the client sends chat requests. Defaults to the built-in mock route;
 * point it at the RAG backend (e.g. FastAPI) once it speaks the AI SDK UI
 * message stream protocol.
 */
export const chatApiUrl = process.env.NEXT_PUBLIC_CHAT_API_URL || "/api/chat";
