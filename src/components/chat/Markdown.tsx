"use client";

import { isValidElement, memo, useMemo, useState, type ComponentProps, type MouseEvent, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { format } from "@/i18n/format";
import { remarkCitations } from "@/lib/chat/citations";
import { highlight, type TokenType } from "@/lib/chat/highlight";
import { CheckIcon, CopyIcon } from "./icons";

/**
 * Renders model output. react-markdown never renders raw HTML (no
 * rehype-raw), so untrusted LLM text can't inject markup or scripts.
 */

function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode; code?: string }>(node)) {
    // <HighlightedCode> carries its source in `code`, not in children.
    return typeof node.props.code === "string" ? node.props.code : textOf(node.props.children);
  }
  return "";
}

/** Xcode-like token colours, tuned for AA contrast on `canvas-alt` in both themes. */
const TOKEN_CLASS: Record<TokenType, string | undefined> = {
  plain: undefined,
  comment: "text-[#5d6c79] italic dark:text-[#8b98a5]",
  string: "text-[#c41a16] dark:text-[#ff8170]",
  number: "text-[#1c00cf] dark:text-[#d9c97c]",
  keyword: "font-medium text-[#9b2393] dark:text-[#ff7ab2]",
  literal: "font-medium text-[#9b2393] dark:text-[#ff7ab2]",
  function: "text-[#326d74] dark:text-[#67b7a4]",
  meta: "text-[#643820] dark:text-[#fd8f3f]",
};

function HighlightedCode({ code, language }: { code: string; language: string }) {
  const tokens = useMemo(() => highlight(code, language), [code, language]);
  return tokens.map((token, i) =>
    TOKEN_CLASS[token.type] ? (
      <span key={i} className={TOKEN_CLASS[token.type]}>
        {token.text}
      </span>
    ) : (
      token.text
    ),
  );
}

/** What `Markdown` needs to link `[n]` markers to a message's numbered sources. */
export interface CitationOptions {
  /** Source titles; marker `[n]` exists only for 1 ≤ n ≤ labels.length. */
  labels: string[];
  /** Element id of source `n`'s chip. */
  targetId: (n: number) => string;
  /** Accessible name template, e.g. "Source {n}: {title}". */
  template: string;
  onSelect: (n: number) => void;
}

function CitationChip({ n, citations }: { n: number; citations: CitationOptions }) {
  const title = citations.labels[n - 1];
  const name = format(citations.template, { n, title });
  return (
    <a
      href={`#${citations.targetId(n)}`}
      aria-label={name}
      title={title}
      data-citation={n}
      onClick={(e: MouseEvent) => {
        // Handle it in place: a hash change would leak into the chat's URL routing.
        e.preventDefault();
        citations.onSelect(n);
      }}
      className="mx-0.5 inline-flex h-[18px] min-w-[18px] -translate-y-px items-center justify-center rounded-full bg-canvas-alt px-1 align-super text-[11px] leading-none font-semibold text-ink-secondary no-underline transition hover:bg-hairline/70 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
    >
      {n}
    </a>
  );
}

function CodeBlock({ children, copyLabel, copiedLabel }: { children: ReactNode; copyLabel: string; copiedLabel: string }) {
  const [copied, setCopied] = useState(false);
  const code = isValidElement<{ className?: string; children?: ReactNode }>(children) ? children : null;
  const language = /language-([\w+-]+)/.exec(code?.props.className ?? "")?.[1];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(textOf(children).replace(/\n$/, ""));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard can be blocked (permissions, insecure context); fail quietly.
    }
  };

  return (
    <div className="my-4 overflow-hidden rounded-2xl border border-hairline bg-canvas-alt">
      <div className="flex items-center justify-between px-4 py-2 text-fine text-ink-secondary">
        <span className="font-mono">{language ?? "text"}</span>
        <button type="button" onClick={copy} className="flex items-center gap-1 rounded-md px-1.5 py-0.5 hover:text-ink">
          {copied ? <CheckIcon /> : <CopyIcon />}
          {copied ? copiedLabel : copyLabel}
        </button>
      </div>
      {/* Fences without a language render through the inline `code` style; reset it here. */}
      <pre className="overflow-x-auto px-4 pb-4 font-mono text-[13.5px] leading-6 text-ink [&>code]:bg-transparent [&>code]:p-0 [&>code]:text-[length:inherit]">
        {children}
      </pre>
    </div>
  );
}

function buildComponents(copyLabel: string, copiedLabel: string, citations?: CitationOptions): Components {
  return {
    sup: (props: ComponentProps<"sup"> & { "data-cite"?: string }) => {
      const n = Number(props["data-cite"]);
      if (citations && n >= 1 && n <= citations.labels.length) return <CitationChip n={n} citations={citations} />;
      return <sup className={props.className}>{props.children}</sup>;
    },
    p: (props) => <p className="my-3 first:mt-0 last:mb-0" {...props} />,
    ul: (props) => <ul className="my-3 list-disc space-y-1.5 pl-6 marker:text-ink-tertiary" {...props} />,
    ol: (props) => <ol className="my-3 list-decimal space-y-1.5 pl-6 marker:text-ink-secondary" {...props} />,
    h1: (props) => <h3 className="mt-6 mb-2 text-[20px] font-semibold" {...props} />,
    h2: (props) => <h3 className="mt-6 mb-2 text-[18px] font-semibold" {...props} />,
    h3: (props) => <h4 className="mt-5 mb-2 text-[17px] font-semibold" {...props} />,
    a: ({ href, ...props }) => (
      <a href={href} target="_blank" rel="noopener noreferrer" className="text-accent-ink underline underline-offset-4" {...props} />
    ),
    blockquote: (props) => <blockquote className="my-3 border-l-2 border-hairline pl-4 text-ink-secondary" {...props} />,
    hr: () => <hr className="my-6 border-hairline" />,
    table: (props) => (
      <div className="my-4 overflow-x-auto rounded-xl border border-hairline">
        <table className="w-full border-collapse text-left text-[15px]" {...props} />
      </div>
    ),
    tr: (props) => <tr className="border-b border-hairline last:border-b-0" {...props} />,
    th: (props) => <th className="bg-canvas-alt px-3 py-2 font-semibold" {...props} />,
    td: (props) => <td className="px-3 py-2" {...props} />,
    pre: ({ children }) => (
      <CodeBlock copyLabel={copyLabel} copiedLabel={copiedLabel}>
        {children}
      </CodeBlock>
    ),
    code: ({ className, ...props }: ComponentProps<"code">) =>
      // Fenced blocks carry `language-*` and are styled by <CodeBlock>; the rest is inline.
      className?.startsWith("language-") ? (
        <code className={className} {...props}>
          {typeof props.children === "string" ? (
            <HighlightedCode code={props.children} language={className.slice("language-".length)} />
          ) : (
            props.children
          )}
        </code>
      ) : (
        <code className="rounded-md bg-canvas-alt px-1.5 py-0.5 font-mono text-[0.9em]" {...props} />
      ),
  };
}

interface MarkdownProps {
  text: string;
  copyLabel: string;
  copiedLabel: string;
  /** Link `[n]` markers to numbered sources. Pass a memoized object. */
  citations?: CitationOptions;
}

/**
 * Memoized so finished messages don't re-parse while a later one streams
 * (the props must be stable: strings and a memoized `citations`).
 */
export const Markdown = memo(function Markdown({ text, copyLabel, copiedLabel, citations }: MarkdownProps) {
  const count = citations?.labels.length ?? 0;
  const remarkPlugins = useMemo(() => [remarkGfm, remarkCitations(count)], [count]);
  return (
    <ReactMarkdown remarkPlugins={remarkPlugins} components={buildComponents(copyLabel, copiedLabel, citations)}>
      {text}
    </ReactMarkdown>
  );
});
