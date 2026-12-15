"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { GlassButton } from "@/components/liquid-glass/glass-button";

type ChatDict = Dictionary["chat"];

const MAX_TEXTAREA_PX = 320;

interface MessageEditorProps {
  dict: ChatDict;
  initialText: string;
  /** Files stay attached, so an empty text is still a valid message. */
  hasFiles: boolean;
  /** False while a response is generating: saving would race the stream. */
  canSave: boolean;
  onSave: (text: string) => void;
  onCancel: () => void;
}

/** Inline editor for a sent user message. Enter saves, Shift+Enter adds a newline, Esc cancels. */
export function MessageEditor({ dict, initialText, hasFiles, canSave, onSave, onCancel }: MessageEditorProps) {
  const [text, setText] = useState(initialText);
  const ref = useRef<HTMLTextAreaElement>(null);

  // Focus with the caret at the end, like editing in place.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }, []);

  // Auto-grow up to a cap, then scroll inside the textarea.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, MAX_TEXTAREA_PX)}px`;
  }, [text]);

  const valid = canSave && (text.trim().length > 0 || hasFiles);

  const save = () => {
    if (!valid) return;
    onSave(text.trim());
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter confirms IME composition (Japanese, Vietnamese Telex, ...); never save then.
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (e.key === "Escape") {
      e.preventDefault();
      onCancel();
    } else if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      save();
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="w-full max-w-[85%] rounded-3xl border border-hairline bg-field p-2 transition focus-within:border-ink-tertiary"
    >
      <textarea
        ref={ref}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKeyDown}
        rows={1}
        aria-label={dict.editMessage}
        className="block w-full resize-none bg-transparent px-3 py-2 text-[16px] leading-7 text-ink outline-none"
      />
      <div className="flex justify-end gap-2 pt-1">
        <GlassButton size="sm" onClick={onCancel}>
          {dict.cancel}
        </GlassButton>
        <GlassButton size="sm" material="tinted" type="submit" disabled={!valid} className="bg-ink text-canvas">
          {dict.saveEdit}
        </GlassButton>
      </div>
    </form>
  );
}
