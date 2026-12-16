/**
 * Detects template placeholders left in site.ts ("Your Name", example.com, …)
 * so a production build or a RAG ingest doesn't ship them. Free of imports:
 * next.config.ts and scripts/check-site.mjs load it directly.
 */

export interface SiteIdentity {
  name: string;
  handle: string;
  email: string;
  url: string;
  socials: readonly { label: string; href: string }[];
}

export interface PlaceholderIssue {
  field: string;
  value: string;
}

const PLACEHOLDER_NAMES = new Set(["your name", "first last", "john doe", "jane doe"]);
const PLACEHOLDER_HANDLES = new Set(["yourname", "your-name", "username"]);
// example.com/.org/.net (RFC 2606) and the template's own yourname.dev.
const PLACEHOLDER_DOMAIN = /(^|[@.\/])(example\.(com|org|net)|yourname\.[a-z]+)(\/|$)/i;

function isBareHomePage(href: string): boolean {
  try {
    const url = new URL(href);
    return url.pathname.replace(/\/+$/, "") === "" && !url.search && !url.hash;
  } catch {
    return false;
  }
}

export function findPlaceholders(site: SiteIdentity): PlaceholderIssue[] {
  const issues: PlaceholderIssue[] = [];
  if (PLACEHOLDER_NAMES.has(site.name.trim().toLowerCase())) issues.push({ field: "name", value: site.name });
  if (PLACEHOLDER_HANDLES.has(site.handle.trim().toLowerCase())) issues.push({ field: "handle", value: site.handle });
  if (PLACEHOLDER_DOMAIN.test(site.email)) issues.push({ field: "email", value: site.email });
  if (PLACEHOLDER_DOMAIN.test(site.url)) issues.push({ field: "url", value: site.url });
  for (const social of site.socials) {
    if (isBareHomePage(social.href)) issues.push({ field: `socials.${social.label}`, value: social.href });
  }
  return issues;
}

export function formatPlaceholderReport(issues: PlaceholderIssue[]): string {
  return [
    `src/content/site.ts still has ${issues.length} placeholder value(s):`,
    ...issues.map((i) => `  - ${i.field}: ${JSON.stringify(i.value)}`),
    "Replace them with real data before deploying to production or running the RAG ingest.",
  ].join("\n");
}
