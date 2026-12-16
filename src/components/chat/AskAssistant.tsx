import { useId } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
import { format } from "@/i18n/format";
import { cn } from "@/lib/cn";
import { chatPromptHref } from "@/lib/chat/prompt-link";

interface AskAssistantProps {
  lang: Locale;
  dict: Dictionary["askAssistant"];
  /** Which page this sits on: picks the button label, prompt and suggested questions. */
  kind: "project" | "post";
  /** The case study's or article's title, filled into the questions. */
  title: string;
  className?: string;
}

/**
 * "Ask about this project / article": plain links that open the chat with a
 * question already typed (see lib/chat/prompt-link.ts). A server component
 * with no JavaScript of its own; the questions name the page so retrieval
 * lands on its documents.
 */
export function AskAssistant({ lang, dict, kind, title, className }: AskAssistantProps) {
  const headingId = useId();
  const copy = dict[kind];
  const vars = { title };

  return (
    <section aria-labelledby={headingId} className={cn("rounded-card bg-canvas-alt p-7 md:p-8", className)}>
      <h2 id={headingId} className="text-fine font-semibold tracking-wide text-ink-secondary uppercase">
        {dict.title}
      </h2>
      <p className="mt-3 text-body text-ink">{copy.body}</p>
      <a
        href={chatPromptHref(lang, format(copy.prompt, vars))}
        className="mt-5 inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-[17px] font-medium text-white transition-colors hover:bg-accent-hover focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:outline-none"
      >
        {copy.button} <span aria-hidden>›</span>
      </a>
      <ul aria-label={dict.suggestionsLabel} className="mt-5 flex flex-col gap-2">
        {copy.questions.map((template) => {
          const question = format(template, vars);
          return (
            <li key={template}>
              <a
                href={chatPromptHref(lang, question)}
                className="inline-block rounded-2xl bg-canvas px-4 py-2.5 text-fine text-ink transition-colors hover:bg-hairline/60 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
              >
                {question}
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
