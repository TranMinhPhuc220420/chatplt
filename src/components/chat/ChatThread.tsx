"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type FileUIPart } from "ai";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { cn } from "@/lib/cn";
import { chatApiUrl, type ChatModelId } from "@/lib/chat/models";
import { MAX_PREFILL_CHARS } from "@/lib/chat/prefill";
import { rate } from "@/lib/chat/feedback";
import { conversations, titleFrom } from "@/lib/chat/store";
import type { ChatMessage, ChatRequestBody } from "@/lib/chat/types";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import { Composer, type ComposerHandle } from "./Composer";
import { GlassIconButton } from "./GlassIconButton";
import { ArrowDownIcon } from "./icons";
import { MessageView, PendingMessage } from "./MessageView";

type ChatDict = Dictionary["chat"];

const STICK_THRESHOLD_PX = 96;

interface ChatThreadProps {
  id: string;
  lang: Locale;
  dict: ChatDict;
  model: ChatModelId;
  initialMessages: ChatMessage[];
  /** Called once, when the first message of a new conversation is sent. */
  onCreated: (id: string) => void;
}

function textLength(message: ChatMessage | undefined) {
  return message?.parts.reduce((n, p) => n + (p.type === "text" ? p.text.length : 0), 0) ?? 0;
}

function plainText(message: ChatMessage | undefined) {
  return message?.parts.map((p) => (p.type === "text" ? p.text : "")).join("") ?? "";
}

function firstUserText(messages: ChatMessage[]) {
  const first = messages.find((m) => m.role === "user");
  return (
    first?.parts.map((p) => (p.type === "text" ? p.text : p.type === "file" ? (p.filename ?? "") : "")).join(" ") ?? ""
  );
}

export function ChatThread({ id, lang, dict, model, initialMessages, onCreated }: ChatThreadProps) {
  const transport = useMemo(() => new DefaultChatTransport<ChatMessage>({ api: chatApiUrl }), []);
  // Sent with every request (send, regenerate, retry) so model switches apply immediately.
  const requestBody: ChatRequestBody = { model, locale: lang };

  // Seed once: the store keeps updating `initialMessages` as this thread saves.
  const [seed] = useState(initialMessages);
  const { messages, sendMessage, status, stop, regenerate, error, clearError } = useChat<ChatMessage>({
    id,
    messages: seed,
    transport,
  });

  // Leaving the conversation mid-stream: cancel the request instead of letting it run on.
  const stopRef = useRef(stop);
  useEffect(() => {
    stopRef.current = stop;
  }, [stop]);
  useEffect(() => () => void stopRef.current(), []);

  const busy = status === "submitted" || status === "streaming";

  // Persist whenever the conversation settles, and once right after sending so
  // it shows in the sidebar (and survives a reload) while the answer streams.
  const created = useRef(seed.length > 0);
  useEffect(() => {
    if (messages.length === 0 || status === "streaming") return;
    conversations.save(id, messages, titleFrom(firstUserText(messages)));
    if (!created.current) {
      created.current = true;
      onCreated(id);
    }
  }, [id, messages, status, onCreated]);

  // --- Scrolling: follow the stream only while the reader is at the bottom.
  // Scrolling up (wheel, touch, keys) detaches from the bottom right away, even
  // within the stick threshold, so streaming never drags the reader back down.
  const scrollRef = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const detached = useRef(false);
  // A smooth "jump to latest" is in flight: its intermediate positions aren't the reader leaving.
  const jumping = useRef(false);
  const [showJump, setShowJump] = useState(false);
  // What the reader last saw at the bottom; anything newer lights the jump button's dot.
  const contentKey = `${messages.length}:${textLength(messages.at(-1))}:${status}`;
  const [seenKey, setSeenKey] = useState(contentKey);
  const unseen = showJump && seenKey !== contentKey;

  const scrollToBottom = (smooth = false) => {
    const el = scrollRef.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ top: el.scrollHeight, behavior: smooth && !reduce ? "smooth" : "auto" });
  };

  const stick = () => {
    atBottom.current = true;
    detached.current = false;
    setShowJump(false);
  };

  useLayoutEffect(() => {
    if (atBottom.current) scrollToBottom();
  }, [messages, status]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (jumping.current) {
      if (distance < 8) jumping.current = false;
      return;
    }
    // Once detached, only coming (almost) all the way back down re-attaches.
    const near = distance < (detached.current ? 8 : STICK_THRESHOLD_PX);
    if (near) detached.current = false;
    if (near !== atBottom.current || showJump === near) {
      atBottom.current = near;
      setShowJump(!near);
      if (!near) setSeenKey(contentKey);
    }
  };

  const detach = () => {
    const el = scrollRef.current;
    if (!el || el.scrollHeight <= el.clientHeight) return;
    jumping.current = false;
    detached.current = true;
    atBottom.current = false;
  };

  const composerRef = useRef<ComposerHandle>(null);
  const empty = messages.length === 0;

  // Content also grows without a message change (fonts, wrapping, the sources
  // block, a resized window): keep the bottom in view while stuck to it.
  const listRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const list = listRef.current;
    const scroller = scrollRef.current;
    if (!list || !scroller) return;
    const observer = new ResizeObserver(() => {
      if (atBottom.current && !jumping.current) scroller.scrollTop = scroller.scrollHeight;
    });
    observer.observe(list);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [empty]);

  // A question handed over from a case study or blog post (`?q=`): put it in
  // the message box for the reader to send or edit, never send it for them.
  // Then drop it from the URL so a reload or a shared link doesn't refill it.
  useEffect(() => {
    if (!empty) return;
    const params = new URLSearchParams(window.location.search);
    const question = params.get("q")?.trim().slice(0, MAX_PREFILL_CHARS);
    if (!question) return;
    composerRef.current?.setText(question);
    params.delete("q");
    const rest = params.toString();
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${rest ? `?${rest}` : ""}${window.location.hash}`);
  }, [empty]);

  // The empty state and the thread render the composer in different places, so
  // it remounts on the first message; keep the caret in it.
  useEffect(() => {
    if (!empty) composerRef.current?.focus();
  }, [empty]);

  const submit = (text: string, files: FileUIPart[]) => {
    clearError();
    stick();
    void sendMessage(files.length ? { text, files } : { text }, { body: requestBody });
  };

  // Editing keeps the message id and its attachments; the SDK drops every later
  // message and regenerates from the edited one.
  const editMessage = (message: ChatMessage, text: string) => {
    if (busy) return;
    clearError();
    stick();
    const files = message.parts.filter((p): p is FileUIPart => p.type === "file");
    void sendMessage({ text, files, messageId: message.id }, { body: requestBody });
    composerRef.current?.focus();
  };

  const last = messages.at(-1);
  const waitingForFirstChunk = status === "submitted" && last?.role === "user";

  const composer = (
    <Composer ref={composerRef} dict={dict} busy={busy} onSubmit={submit} onStop={() => void stop()} />
  );

  if (empty) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 pb-[12vh]">
        <div className="w-full max-w-[720px]">
          <h1 className="mb-2 text-center text-[28px] font-semibold tracking-tight text-ink md:text-[32px]">
            {dict.greeting}
          </h1>
          <p className="mb-8 text-center text-body text-ink-secondary">{dict.subtitle}</p>
          {composer}
          <ul className="mt-4 flex flex-wrap justify-center gap-2">
            {dict.suggestions.map((s) => (
              <li key={s}>
                <GlassButton size="sm" onClick={() => submit(s, [])} className="font-medium">
                  {s}
                </GlassButton>
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={scrollRef}
        onScroll={onScroll}
        onScrollEnd={() => {
          jumping.current = false;
          onScroll();
        }}
        onWheel={(e) => e.deltaY < 0 && detach()}
        onTouchMove={detach}
        onKeyDown={(e) => ["ArrowUp", "PageUp", "Home"].includes(e.key) && detach()}
        data-chat-scroller
        className="flex-1 overflow-y-auto"
      >
        <ol ref={listRef} aria-busy={busy} className="mx-auto flex w-full max-w-[760px] flex-col gap-8 px-4 pt-6 pb-10 md:px-6">
          {messages.map((message, i) => {
            const isLast = i === messages.length - 1;
            return (
              <li key={message.id}>
                <MessageView
                  message={message}
                  dict={dict}
                  streaming={isLast && status === "streaming" && message.role === "assistant"}
                  canRegenerate={isLast && !busy && message.role === "assistant"}
                  onRegenerate={() => void regenerate({ messageId: message.id, body: requestBody })}
                  canEdit={!busy}
                  onEdit={(text) => editMessage(message, text)}
                  onRate={(rating) =>
                    rate({
                      messageId: message.id,
                      rating,
                      question: plainText(messages.slice(0, i).findLast((m) => m.role === "user")),
                      answer: plainText(message),
                      locale: lang,
                    })
                  }
                />
              </li>
            );
          })}
          {waitingForFirstChunk && (
            <li>
              <PendingMessage label={dict.searching} />
            </li>
          )}
          {error && !busy && (
            <li role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-danger/30 bg-danger/5 px-4 py-3 text-fine text-ink">
              {dict.error}
              <GlassButton
                size="sm"
                material="tinted"
                onClick={() => {
                  clearError();
                  void regenerate({ body: requestBody });
                }}
                className="bg-ink text-canvas"
              >
                {dict.retry}
              </GlassButton>
            </li>
          )}
        </ol>
      </div>

      <div className="relative mx-auto w-full max-w-[760px] px-4 pb-3 md:px-6">
        {/* Clear glass over the thread: the messages bend under it as they scroll by. */}
        <div
          className={cn(
            "absolute -top-14 left-1/2 z-10 -translate-x-1/2 transition-opacity",
            showJump ? "opacity-100" : "pointer-events-none opacity-0",
          )}
        >
          <GlassIconButton
            label={dict.scrollToBottom}
            tabIndex={showJump ? 0 : -1}
            aria-hidden={!showJump || undefined}
            onClick={() => {
              stick();
              jumping.current = true;
              scrollToBottom(true);
            }}
          >
            <ArrowDownIcon />
          </GlassIconButton>
          {/* New content arrived below while the reader was scrolled up. */}
          {unseen && (
            <span
              aria-hidden
              data-unseen
              className="pointer-events-none absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-accent ring-2 ring-canvas"
            />
          )}
        </div>
        {composer}
        <p className="pt-2 text-center text-[12px] text-ink-secondary">{dict.disclaimer}</p>
      </div>
      {/* One polite announcement per turn instead of reading every streamed token. */}
      <p role="status" className="sr-only">
        {busy ? dict.searching : ""}
      </p>
    </div>
  );
}
