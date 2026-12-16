"use client";

import type { SourceDocumentUIPart, SourceUrlUIPart } from "ai";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { format } from "@/i18n/format";
import { cn } from "@/lib/cn";
import type { ChatMessage, FeedbackRating } from "@/lib/chat/types";
import {
  CheckIcon,
  CopyIcon,
  DocIcon,
  GlobeIcon,
  PencilIcon,
  RefreshIcon,
  Spinner,
  ThumbDownIcon,
  ThumbUpIcon,
} from "./icons";
import { Markdown, type CitationOptions } from "./Markdown";
import { MessageEditor } from "./MessageEditor";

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

function sourceLabel(source: SourcePart) {
  return source.title || (source.type === "source-url" ? hostname(source.url) : source.sourceId);
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function ActionButton({
  label,
  onClick,
  children,
  pressed,
  ref,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  /** Makes it a toggle button (`aria-pressed`). */
  pressed?: boolean;
  ref?: React.Ref<HTMLButtonElement>;
}) {
  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      className={cn(
        "flex size-8 items-center justify-center rounded-lg text-ink-secondary transition hover:bg-canvas-alt hover:text-ink",
        pressed && "text-ink",
      )}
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

interface SourcesProps {
  sources: SourcePart[];
  dict: ChatDict;
  targetId: (n: number) => string;
  /** Source number flashed after its inline citation was followed. */
  active: number | null;
}

function Sources({ sources, dict, targetId, active }: SourcesProps) {
  return (
    <section aria-label={dict.sources} className="mt-4">
      <h3 className="mb-2 text-fine font-semibold text-ink-secondary">{dict.sources}</h3>
      <ol className="flex flex-wrap gap-2">
        {sources.map((source, i) => {
          const label = sourceLabel(source);
          const body = (
            <>
              <span className="flex size-5 items-center justify-center rounded-full bg-canvas text-[11px] font-semibold text-ink-secondary">
                {i + 1}
              </span>
              {source.type === "source-url" ? <GlobeIcon /> : <DocIcon />}
              <span className="max-w-[200px] truncate">{label}</span>
            </>
          );
          const chip = cn(
            "flex items-center gap-2 rounded-full bg-canvas-alt py-1.5 pr-3 pl-1.5 text-fine text-ink outline-none transition-shadow duration-300",
            "focus-visible:ring-2 focus-visible:ring-accent",
            active === i + 1 && "ring-2 ring-accent",
          );
          const shared = { id: targetId(i + 1), "data-source": i + 1, "data-active": active === i + 1 || undefined };
          return (
            <li key={source.sourceId}>
              {source.type === "source-url" ? (
                <a
                  {...shared}
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(chip, "hover:bg-hairline/60")}
                >
                  {body}
                </a>
              ) : (
                // Documents have no URL yet; a real backend can add a signed link via providerMetadata.
                // tabIndex -1: not a tab stop, but an inline citation can move focus here.
                <span {...shared} tabIndex={-1} className={chip} title={source.filename}>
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
  /** Editing is offered on user messages while nothing is generating. */
  canEdit?: boolean;
  /** Replace this user message's text, drop everything after it and regenerate. */
  onEdit?: (text: string) => void;
  /** The reader's 👍 / 👎 on this answer, if any (assistant messages). */
  feedback?: FeedbackRating;
  /** Rate this answer; `null` takes the rating back. Omitted: no feedback buttons. */
  onFeedback?: (rating: FeedbackRating | null) => void;
}

function FeedbackButtons({
  dict,
  value,
  onChange,
}: {
  dict: ChatDict;
  value: FeedbackRating | undefined;
  onChange: (rating: FeedbackRating | null) => void;
}) {
  // Pressing the chosen thumb again takes the rating back.
  const toggle = (rating: FeedbackRating) => onChange(value === rating ? null : rating);
  return (
    <>
      <ActionButton label={dict.goodResponse} pressed={value === "up"} onClick={() => toggle("up")}>
        <ThumbUpIcon filled={value === "up"} />
      </ActionButton>
      <ActionButton label={dict.badResponse} pressed={value === "down"} onClick={() => toggle("down")}>
        <ThumbDownIcon filled={value === "down"} />
      </ActionButton>
      <span role="status" className="sr-only">
        {value ? dict.feedbackThanks : ""}
      </span>
    </>
  );
}

export function MessageView(props: MessageViewProps) {
  return props.message.role === "user" ? <UserMessage {...props} /> : <AssistantMessage {...props} />;
}

function UserMessage({ message, dict, canEdit = false, onEdit }: MessageViewProps) {
  const [editing, setEditing] = useState(false);
  const editButton = useRef<HTMLButtonElement>(null);
  const files = message.parts.filter((p) => p.type === "file");
  const text = textOf(message);

  const cancel = () => {
    setEditing(false);
    // Give focus back to where editing started.
    requestAnimationFrame(() => editButton.current?.focus());
  };

  if (editing && onEdit) {
    return (
      <div className="flex flex-col items-end gap-2" data-role="user" data-editing>
        <h2 className="sr-only">{dict.you}</h2>
        <MessageEditor
          dict={dict}
          initialText={text}
          hasFiles={files.length > 0}
          canSave={canEdit}
          onCancel={cancel}
          onSave={(next) => {
            setEditing(false);
            if (next !== text) onEdit(next);
          }}
        />
      </div>
    );
  }

  return (
    <div className="group/message flex flex-col items-end gap-2" data-role="user">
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
      {text && (
        <p className="max-w-[85%] rounded-3xl bg-canvas-alt px-5 py-2.5 text-[16px] leading-7 whitespace-pre-wrap text-ink">
          {text}
        </p>
      )}
      {(text || (canEdit && onEdit)) && (
        <div className="flex gap-0.5 opacity-100 transition md:opacity-0 md:group-hover/message:opacity-100 md:group-focus-within/message:opacity-100">
          {text && <CopyButton text={text} dict={dict} />}
          {canEdit && onEdit && (
            <ActionButton ref={editButton} label={dict.edit} onClick={() => setEditing(true)}>
              <PencilIcon />
            </ActionButton>
          )}
        </div>
      )}
    </div>
  );
}

function AssistantMessage({
  message,
  dict,
  streaming,
  canRegenerate,
  onRegenerate,
  feedback,
  onFeedback,
}: MessageViewProps) {
  const uid = useId();
  const [active, setActive] = useState<number | null>(null);
  const flash = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(flash.current), []);

  const sources = message.parts.filter((p): p is SourcePart => p.type === "source-url" || p.type === "source-document");
  const retrieval = message.parts.find(
    (p): p is Extract<ChatMessage["parts"][number], { type: "data-retrieval" }> => p.type === "data-retrieval",
  )?.data;
  const text = textOf(message);

  const targetId = useCallback((n: number) => `${uid}-source-${n}`, [uid]);
  // Follow an inline [n] marker: bring its source chip into view, focus it and flash a ring.
  const onSelect = useCallback(
    (n: number) => {
      const el = document.getElementById(targetId(n));
      if (!el) return;
      el.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion() ? "auto" : "smooth" });
      el.focus({ preventScroll: true });
      setActive(n);
      clearTimeout(flash.current);
      flash.current = setTimeout(() => setActive(null), 2000);
    },
    [targetId],
  );
  // Stable while the titles don't change, so finished messages keep their memoized Markdown.
  const labelKey = sources.map(sourceLabel).join("\u0000");
  const citations = useMemo<CitationOptions | undefined>(
    () =>
      labelKey
        ? { labels: labelKey.split("\u0000"), targetId, template: dict.citeSource, onSelect }
        : undefined,
    [labelKey, targetId, dict.citeSource, onSelect],
  );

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
              <Markdown text={part.text} copyLabel={dict.copyCode} copiedLabel={dict.copied} citations={citations} />
            </div>
          );
        }
        return null;
      })}

      {streaming && <span aria-hidden className="ml-0.5 inline-block h-4 w-2 animate-pulse rounded-sm bg-ink align-middle" />}

      {sources.length > 0 && !streaming && <Sources sources={sources} dict={dict} targetId={targetId} active={active} />}

      {!streaming && text && (
        <div
          className={cn(
            "mt-2 flex gap-0.5 opacity-100 transition",
            // Hover-only on desktop, except while a rating is set: the chosen thumb stays in view.
            !feedback && "md:opacity-0 md:group-hover/message:opacity-100 md:group-focus-within/message:opacity-100",
          )}
        >
          <CopyButton text={text} dict={dict} />
          {canRegenerate && (
            <ActionButton label={dict.regenerate} onClick={onRegenerate}>
              <RefreshIcon />
            </ActionButton>
          )}
          {onFeedback && <FeedbackButtons dict={dict} value={feedback} onChange={onFeedback} />}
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
