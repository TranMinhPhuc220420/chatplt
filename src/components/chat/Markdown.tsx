"use client";

import { isValidElement, memo, useState, type ComponentProps, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { CheckIcon, CopyIcon } from "./icons";

/**
 * Renders model output. react-markdown never renders raw HTML (no
 * rehype-raw), so untrusted LLM text can't inject markup or scripts.
 */

function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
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

function buildComponents(copyLabel: string, copiedLabel: string): Components {
  return {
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
        <code className={className} {...props} />
      ) : (
        <code className="rounded-md bg-canvas-alt px-1.5 py-0.5 font-mono text-[0.9em]" {...props} />
      ),
  };
}

interface MarkdownProps {
  text: string;
  copyLabel: string;
  copiedLabel: string;
}

/** Memoized so finished messages don't re-parse while a later one streams. */
export const Markdown = memo(function Markdown({ text, copyLabel, copiedLabel }: MarkdownProps) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={buildComponents(copyLabel, copiedLabel)}>
      {text}
    </ReactMarkdown>
  );
});
