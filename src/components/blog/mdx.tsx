import { lang as rootLang } from "next/root-params";
import { isValidElement, type ReactNode } from "react";
import { defaultLocale, hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";

/** Plain text of a React tree (for heading ids). */
function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

/** URL-safe id that keeps non-Latin letters, so Japanese headings get readable anchors. */
export function slugify(node: ReactNode): string {
  return textOf(node)
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s+/g, "-");
}

/** Section heading with an id and an anchor link, so sections can be linked and listed in the TOC. */
export async function AnchoredHeading({ level, children, className }: { level: 2 | 3; children?: ReactNode; className?: string }) {
  const id = slugify(children);
  const Tag = `h${level}` as const;
  // MDX components get no params: the locale comes from the root param.
  const value = await rootLang();
  const dict = await getDictionary(value && hasLocale(value) ? value : defaultLocale);
  return (
    <Tag id={id} className={cn("group relative scroll-mt-28", className)}>
      {children}
      {/*
        Reachable by keyboard and shown on focus; faintly visible on touch
        screens, which have no hover.
      */}
      <a
        href={`#${id}`}
        aria-label={dict.blog.anchor}
        className="ml-2 rounded-md font-normal text-ink-tertiary no-underline opacity-0 transition-opacity group-hover:opacity-100 hover:text-accent-ink focus-visible:opacity-100 [@media(hover:none)]:opacity-60"
      >
        #
      </a>
    </Tag>
  );
}

const calloutStyles = {
  note: { icon: "ℹ️", ring: "border-accent/40 bg-accent/[0.06]" },
  tip: { icon: "💡", ring: "border-[#34c759]/40 bg-[#34c759]/[0.07]" },
  warning: { icon: "⚠️", ring: "border-[#ff9f0a]/50 bg-[#ff9f0a]/[0.08]" },
} as const;

/** `<Callout type="tip" title="…">…</Callout>` in MDX. */
export function Callout({
  type = "note",
  title,
  children,
}: {
  type?: keyof typeof calloutStyles;
  title?: string;
  children?: ReactNode;
}) {
  const style = calloutStyles[type];
  return (
    <aside className={cn("my-10 flex gap-4 rounded-card border p-6", style.ring)}>
      <span aria-hidden className="text-[22px] leading-none">
        {style.icon}
      </span>
      <div className="min-w-0 [&_p]:mb-0 [&_p]:text-body [&_p+p]:mt-3">
        {title && <p className="mb-2! font-semibold text-ink">{title}</p>}
        {children}
      </div>
    </aside>
  );
}

/** `<Stats items={[{ value: "62%", label: "…" }]} />` in MDX: big numbers in a row. */
export function Stats({ items }: { items: { value: string; label: string }[] }) {
  return (
    <dl
      className={cn(
        "my-12 grid gap-px overflow-hidden rounded-card bg-hairline",
        items.length > 2 ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-2",
      )}
    >
      {items.map((item) => (
        <div key={item.label} className="flex flex-col gap-2 bg-canvas-alt p-6">
          <dt className="order-2 text-body text-ink-secondary">{item.label}</dt>
          <dd className="order-1 bg-gradient-to-r from-accent to-[#bf5af2] bg-clip-text text-[44px] leading-none font-semibold tracking-tight text-transparent">
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
