import { createElement, Fragment, type ReactNode } from "react";

/** Fill `{key}` placeholders in a dictionary string. Unknown keys are left as-is. */
export function format(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in vars ? String(vars[key]) : match,
  );
}

/**
 * Like `format`, but values can be React nodes (links, components).
 * Returns keyed nodes, ready to render.
 */
export function formatNodes(template: string, vars: Record<string, ReactNode>): ReactNode[] {
  return template.split(/(\{\w+\})/g).map((part, i) => {
    const key = /^\{(\w+)\}$/.exec(part)?.[1];
    const value = key && key in vars ? vars[key] : part;
    return createElement(Fragment, { key: i }, value);
  });
}

/**
 * Format an ISO date (YYYY-MM-DD) for a BCP 47 locale tag, e.g.
 * "November 24, 2026" / "2026年11月24日". Pinned to UTC so the server and
 * the browser always agree on the day.
 */
export function formatDate(iso: string, localeTag: string): string {
  return new Intl.DateTimeFormat(localeTag, {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}
