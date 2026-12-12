import type { MDXComponents } from "mdx/types";
import { AnchoredHeading, Callout, Stats } from "@/components/blog/mdx";

/**
 * Apple-style typography for case study MDX. Required by @next/mdx in the
 * App Router. Colors use adaptive tokens, so light/dark mode just works.
 */
const components: MDXComponents = {
  // Headings get ids + anchors, so the blog's table of contents can link to them.
  h2: ({ children }) => (
    <AnchoredHeading level={2} className="mt-16 mb-6 text-title text-ink first:mt-0">
      {children}
    </AnchoredHeading>
  ),
  h3: ({ children }) => (
    <AnchoredHeading level={3} className="mt-10 mb-4 text-[21px] leading-snug font-semibold text-ink">
      {children}
    </AnchoredHeading>
  ),
  p: (props) => <p className="mb-6 text-lede text-ink-secondary" {...props} />,
  ul: (props) => <ul className="mb-6 list-disc space-y-2 pl-6 text-lede text-ink-secondary marker:text-ink-tertiary" {...props} />,
  ol: (props) => <ol className="mb-6 list-decimal space-y-2 pl-6 text-lede text-ink-secondary" {...props} />,
  li: (props) => <li className="pl-1" {...props} />,
  strong: (props) => <strong className="font-semibold text-ink" {...props} />,
  a: (props) => <a className="text-accent-ink underline-offset-4 hover:underline" {...props} />,
  blockquote: (props) => (
    <blockquote
      className="my-12 border-l-4 border-accent pl-6 text-[28px] leading-snug font-semibold tracking-tight text-ink [&_p]:mb-0 [&_p]:text-inherit"
      {...props}
    />
  ),
  pre: (props) => (
    <pre
      className="mb-8 overflow-x-auto rounded-card bg-canvas-alt p-6 font-mono text-[14px] leading-relaxed text-ink [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-inherit"
      {...props}
    />
  ),
  code: (props) => <code className="rounded-md bg-hairline/40 px-1.5 py-0.5 font-mono text-[0.9em] text-ink" {...props} />,
  hr: () => <hr className="my-16 border-hairline" />,
  em: (props) => <em className="text-ink italic" {...props} />,
  // Custom blocks available in every MDX file.
  Callout,
  Stats,
};

export function useMDXComponents(): MDXComponents {
  return components;
}
