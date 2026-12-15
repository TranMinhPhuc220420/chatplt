import type { Dictionary } from "@/i18n/dictionaries/en";
import { format } from "@/i18n/format";
import type { ChatMessage, Conversation } from "@/lib/chat/types";

type ChatDict = Dictionary["chat"];

/** A file name that every OS accepts: no path or reserved characters, no runs of dashes. */
export function markdownFileName(title: string): string {
  const base = title
    .replace(/[\\/:*?"<>|#%&{}$!'`@+=]+/g, " ")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60)
    .replace(/^[-.]+|[-.]+$/g, "");
  return `${base || "chat"}.md`;
}

function messageToMarkdown(message: ChatMessage, dict: ChatDict): string {
  const body: string[] = [];
  const sources: string[] = [];
  for (const part of message.parts) {
    if (part.type === "text" && part.text.trim()) body.push(part.text.trim());
    else if (part.type === "file") body.push(`_${format(dict.shell.exportAttachment, { name: part.filename ?? part.mediaType })}_`);
    else if (part.type === "source-url") sources.push(`[${part.title || part.url}](${part.url})`);
    else if (part.type === "source-document") sources.push(part.filename ? `${part.title} (${part.filename})` : part.title);
  }
  if (sources.length) body.push(`**${dict.sources}**\n\n${sources.map((s, i) => `${i + 1}. ${s}`).join("\n")}`);
  const who = message.role === "user" ? dict.you : dict.assistant;
  return `### ${who}\n\n${body.join("\n\n")}`;
}

/** The conversation as one Markdown document: title, export date, then each turn under its speaker. */
export function conversationToMarkdown(conversation: Conversation, dict: ChatDict, lang: string): string {
  const date = new Intl.DateTimeFormat(lang, { dateStyle: "long", timeStyle: "short" }).format(new Date());
  const turns = conversation.messages.filter((m) => m.role !== "system").map((m) => messageToMarkdown(m, dict));
  return `# ${conversation.title}\n\n_${format(dict.shell.exportedAt, { date })}_\n\n---\n\n${turns.join("\n\n---\n\n")}\n`;
}

/** Save the conversation as a .md file; returns the file name used. */
export function downloadConversation(conversation: Conversation, dict: ChatDict, lang: string): string {
  const name = markdownFileName(conversation.title);
  const blob = new Blob([conversationToMarkdown(conversation, dict, lang)], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  // Let the download start before the URL goes away.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return name;
}

/** Absolute URL of a chat. History lives in this browser, so it only opens on this device. */
export function chatUrl(lang: string, id: string): string {
  return `${window.location.origin}/${lang}/chat/${encodeURIComponent(id)}`;
}
