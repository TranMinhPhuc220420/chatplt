"use client";

import type { FileUIPart } from "ai";
import { useEffect, useImperativeHandle, useRef, useState, type KeyboardEvent, type Ref } from "react";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { format } from "@/i18n/format";
import { cn } from "@/lib/cn";
import { ArrowUpIcon, CloseIcon, DocIcon, PaperclipIcon, StopIcon } from "./icons";

type ChatDict = Dictionary["chat"];

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_FILES = 5;
// Browsers report an empty type for .md (and sometimes .docx); fall back to the extension.
const TYPES_BY_EXT: Record<string, string> = {
  pdf: "application/pdf",
  txt: "text/plain",
  md: "text/markdown",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};
const ACCEPT = Object.keys(TYPES_BY_EXT).map((ext) => `.${ext}`).join(",");
const MAX_TEXTAREA_PX = 200;

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export interface ComposerHandle {
  focus: () => void;
  setText: (text: string) => void;
}

interface ComposerProps {
  dict: ChatDict;
  busy: boolean;
  onSubmit: (text: string, files: FileUIPart[]) => void;
  onStop: () => void;
  ref?: Ref<ComposerHandle>;
}

export function Composer({ dict, busy, onSubmit, onStop, ref }: ComposerProps) {
  const [text, setText] = useState("");
  const [files, setFiles] = useState<FileUIPart[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useImperativeHandle(ref, () => ({
    focus: () => textareaRef.current?.focus(),
    setText: (value) => {
      setText(value);
      textareaRef.current?.focus();
    },
  }));

  // Auto-grow up to a cap, then scroll inside the textarea.
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, MAX_TEXTAREA_PX)}px`;
  }, [text]);

  const canSend = !busy && (text.trim().length > 0 || files.length > 0);

  const submit = () => {
    if (!canSend) return;
    onSubmit(text.trim(), files);
    setText("");
    setFiles([]);
    setNotice(null);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter confirms IME composition (Japanese, Vietnamese Telex, ...); never send then.
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  const addFiles = async (list: FileList | null) => {
    if (!list) return;
    const accepted: FileUIPart[] = [];
    const rejected: string[] = [];
    for (const file of Array.from(list)) {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      const mediaType = TYPES_BY_EXT[ext];
      if (!mediaType || file.size > MAX_FILE_BYTES || files.length + accepted.length >= MAX_FILES) {
        rejected.push(file.name);
        continue;
      }
      try {
        accepted.push({ type: "file", mediaType: file.type || mediaType, filename: file.name, url: await readAsDataUrl(file) });
      } catch {
        rejected.push(file.name);
      }
    }
    setFiles((prev) => [...prev, ...accepted]);
    setNotice(rejected.length ? format(dict.fileRejected, { name: rejected.join(", ") }) : null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    textareaRef.current?.focus();
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="rounded-[28px] border border-hairline bg-field p-2 shadow-[0_8px_30px_rgba(0,0,0,0.06)] transition focus-within:border-ink-tertiary"
    >
      {files.length > 0 && (
        <ul className="flex flex-wrap gap-2 px-2 pt-1 pb-2">
          {files.map((file, i) => (
            <li key={`${file.filename}-${i}`} className="flex items-center gap-2 rounded-xl bg-canvas-alt py-1.5 pr-1.5 pl-2.5 text-fine">
              <DocIcon />
              <span className="max-w-[180px] truncate">{file.filename}</span>
              <button
                type="button"
                onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                aria-label={format(dict.removeFile, { name: file.filename ?? "" })}
                className="rounded-full p-1 text-ink-secondary hover:bg-hairline/60 hover:text-ink"
              >
                <CloseIcon />
              </button>
            </li>
          ))}
        </ul>
      )}

      <textarea
        ref={textareaRef}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKeyDown}
        rows={1}
        placeholder={dict.placeholder}
        aria-label={dict.placeholder}
        className="block max-h-[200px] w-full resize-none bg-transparent px-3 py-2 text-[16px] leading-6 text-ink outline-none placeholder:text-ink-tertiary"
      />

      <div className="flex items-center justify-between gap-2 pt-1">
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPT}
          multiple
          hidden
          onChange={(e) => addFiles(e.target.files)}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          aria-label={dict.attach}
          title={dict.attach}
          className="flex size-9 items-center justify-center rounded-full text-ink-secondary transition hover:bg-canvas-alt hover:text-ink"
        >
          <PaperclipIcon />
        </button>

        {busy ? (
          <button
            type="button"
            onClick={onStop}
            aria-label={dict.stop}
            title={dict.stop}
            className="flex size-9 items-center justify-center rounded-full bg-ink text-canvas transition hover:opacity-80"
          >
            <StopIcon />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!canSend}
            aria-label={dict.send}
            title={dict.send}
            className={cn(
              "flex size-9 items-center justify-center rounded-full transition",
              canSend ? "bg-ink text-canvas hover:opacity-80" : "bg-hairline text-canvas",
            )}
          >
            <ArrowUpIcon />
          </button>
        )}
      </div>

      {notice && (
        <p role="status" className="px-3 pt-1 pb-1 text-fine text-danger">
          {notice}
        </p>
      )}
    </form>
  );
}
