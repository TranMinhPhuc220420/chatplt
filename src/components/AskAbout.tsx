import type { Dictionary } from "@/i18n/dictionaries/en";
import { format } from "@/i18n/format";
import { chatHref } from "@/lib/chat/prefill";
import { cn } from "@/lib/cn";

interface AskAboutProps {
  lang: string;
  dict: Dictionary["ask"];
  kind: "project" | "post";
  /** The case study or article title, filled into the suggested questions. */
  title: string;
  className?: string;
}

/**
 * Suggested questions about the page being read. Each opens the chat with the
 * question in the message box: it is never sent on the reader's behalf.
 */
export function AskAbout({ lang, dict, kind, title, className }: AskAboutProps) {
  const headingId = `ask-about-${kind}`;
  const questions = dict[kind].map((q) => format(q, { title }));
  return (
    <section aria-labelledby={headingId} data-ask-about className={cn("rounded-stage bg-canvas-alt p-8 md:p-10", className)}>
      <h2 id={headingId} className="text-title text-ink">
        {kind === "project" ? dict.projectTitle : dict.postTitle}
      </h2>
      <p className="mt-2 text-body text-ink-secondary">{dict.body}</p>
      <ul className="mt-6 flex flex-col gap-2">
        {questions.map((q) => (
          <li key={q}>
            <a
              href={chatHref(lang, q)}
              className="group flex min-h-11 items-center justify-between gap-4 rounded-2xl bg-canvas px-5 py-3 text-body text-ink transition-colors hover:bg-canvas/70 hover:text-accent-ink"
            >
              <span>{q}</span>
              <span aria-hidden className="text-ink-tertiary transition-transform group-hover:translate-x-0.5">
                ›
              </span>
            </a>
          </li>
        ))}
      </ul>
      <a href={chatHref(lang)} className="mt-5 inline-block py-2 text-body text-accent-ink hover:underline">
        {dict.own} <span aria-hidden>›</span>
      </a>
    </section>
  );
}
