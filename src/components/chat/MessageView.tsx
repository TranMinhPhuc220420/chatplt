"use client";

import type { SourceDocumentUIPart, SourceUrlUIPart } from "ai";
import { useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { format } from "@/i18n/format";
import { cn } from "@/lib/cn";
import type { ChatMessage } from "@/lib/chat/types";
import { CheckIcon, CopyIcon, DocIcon, GlobeIcon, RefreshIcon, Spinner } from "./icons";
import { Markdown } from "./Markdown";

type ChatDict = Dictionary["chat"];
type SourcePart = SourceUrlUIPart | SourceDocumentUIPart;

function textOf(message: ChatMessage) {
  return message.parts.map((p) => (p.type === "text" ? p.text : "")).join("");
}

function hostname(url: string) {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

function ActionButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex size-8 items-center justify-center rounded-lg text-ink-secondary transition hover:bg-canvas-alt hover:text-ink"
    >
      {children}
    </button>
  );
}

function CopyButton({ text, dict }: { text: string; dict: ChatDict }) {
  const [copied, setCopied] = useState(false);
  return (
    <ActionButton
      label={copied ? dict.copied : dict.copy}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          // Clipboard blocked; nothing useful to show.
        }
      }}
    >
      {copied ? <CheckIcon /> : <CopyIcon />}
    </ActionButton>
  );
}

function Sources({ sources, dict }: { sources: SourcePart[]; dict: ChatDict }) {
  return (
    <section aria-label={dict.sources} className="mt-4">
      <h3 className="mb-2 text-fine font-semibold text-ink-secondary">{dict.sources}</h3>
      <ol className="flex flex-wrap gap-2">
        {sources.map((source, i) => {
          const label = source.title || (source.type === "source-url" ? hostname(source.url) : source.sourceId);
          const body = (
            <>
              <span className="flex size-5 items-center justify-center rounded-full bg-canvas text-[11px] font-semibold text-ink-secondary">
                {i + 1}
              </span>
              {source.type === "source-url" ? <GlobeIcon /> : <DocIcon />}
              <span className="max-w-[200px] truncate">{label}</span>
            </>
          );
          const chip = "flex items-center gap-2 rounded-full bg-canvas-alt py-1.5 pr-3 pl-1.5 text-fine text-ink";
          return (
            <li key={source.sourceId}>
              {source.type === "source-url" ? (
                <a href={source.url} target="_blank" rel="noopener noreferrer" className={cn(chip, "hover:bg-hairline/60")}>
                  {body}
                </a>
              ) : (
                // Documents have no URL yet; a real backend can add a signed link via providerMetadata.
                <span className={chip} title={source.filename}>
                  {body}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

interface MessageViewProps {
  message: ChatMessage;
  dict: ChatDict;
  streaming: boolean;
  canRegenerate: boolean;
  onRegenerate: () => void;
}

export function MessageView({ message, dict, streaming, canRegenerate, onRegenerate }: MessageViewProps) {
  if (message.role === "user") {
    const files = message.parts.filter((p) => p.type === "file");
    return (
      <div className="flex flex-col items-end gap-2" data-role="user">
        <h2 className="sr-only">{dict.you}</h2>
        {files.length > 0 && (
          <ul className="flex flex-wrap justify-end gap-2">
            {files.map((file, i) => (
              <li key={i} className="flex items-center gap-2 rounded-xl border border-hairline px-3 py-2 text-fine">
                <DocIcon />
                <span className="max-w-[200px] truncate">{file.filename}</span>
              </li>
            ))}
          </ul>
        )}
        {textOf(message) && (
          <p className="max-w-[85%] rounded-3xl bg-canvas-alt px-5 py-2.5 text-[16px] leading-7 whitespace-pre-wrap text-ink">
            {textOf(message)}
          </p>
        )}
      </div>
    );
  }

  const sources = message.parts.filter((p): p is SourcePart => p.type === "source-url" || p.type === "source-document");
  const retrieval = message.parts.find(
    (p): p is Extract<ChatMessage["parts"][number], { type: "data-retrieval" }> => p.type === "data-retrieval",
  )?.data;
  const text = textOf(message);

  return (
    <div className="group/message" data-role="assistant">
      <h2 className="sr-only">{dict.assistant}</h2>

      {retrieval && (
        <p className="mb-3 flex items-center gap-2 text-fine text-ink-secondary">
          {retrieval.status === "searching" ? <Spinner /> : <DocIcon />}
          {retrieval.status === "searching"
            ? dict.searching
            : format(dict.searched, { count: String(retrieval.count ?? sources.length) })}
        </p>
      )}

      {message.parts.map((part, i) => {
        if (part.type === "reasoning" && part.text) {
          return (
            <details key={i} className="mb-3 text-fine text-ink-secondary">
              <summary className="cursor-pointer select-none">{dict.reasoning}</summary>
              <p className="mt-2 border-l-2 border-hairline pl-3 whitespace-pre-wrap">{part.text}</p>
            </details>
          );
        }
        if (part.type === "text") {
          return (
            <div key={i} className="text-[16px] leading-7 text-ink">
              <Markdown text={part.text} copyLabel={dict.copyCode} copiedLabel={dict.copied} />
            </div>
          );
        }
        return null;
      })}

      {streaming && <span aria-hidden className="ml-0.5 inline-block h-4 w-2 animate-pulse rounded-sm bg-ink align-middle" />}

      {sources.length > 0 && !streaming && <Sources sources={sources} dict={dict} />}

      {!streaming && text && (
        <div className="mt-2 flex gap-0.5 opacity-100 transition md:opacity-0 md:group-hover/message:opacity-100 md:group-focus-within/message:opacity-100">
          <CopyButton text={text} dict={dict} />
          {canRegenerate && (
            <ActionButton label={dict.regenerate} onClick={onRegenerate}>
              <RefreshIcon />
            </ActionButton>
          )}
        </div>
      )}
    </div>
  );
}

/** Shown between sending and the first streamed chunk. */
export function PendingMessage({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-1.5 py-2" role="status" aria-label={label}>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="size-2 animate-pulse rounded-full bg-ink-tertiary"
          style={{ animationDelay: `${i * 150}ms` }}
        />
      ))}
    </div>
  );
}
