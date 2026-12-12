import { posts } from "@/content/blog";
import { site } from "@/content/site";
import { hasLocale, localeTags, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { postPath } from "@/lib/blog";

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

function escapeXml(value: string): string {
  return value.replace(/[<>&'"]/g, (c) =>
    ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c] as string,
  );
}

/** RSS 2.0 feed of the blog, one per locale (prerendered at build time). */
export async function GET(_request: Request, { params }: RouteContext<"/[lang]/blog/rss.xml">) {
  const { lang } = await params;
  if (!hasLocale(lang)) return new Response("Not found", { status: 404 });
  const { blog } = await getDictionary(lang);
  const blogUrl = `${site.url}/${lang}/blog`;

  const items = posts
    .map((post) => {
      const link = `${site.url}${postPath(lang, post.slug)}`;
      return `    <item>
      <title>${escapeXml(post.title[lang])}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <pubDate>${new Date(`${post.date}T00:00:00Z`).toUTCString()}</pubDate>
      <category>${escapeXml(blog.categories[post.category].label)}</category>
      <description>${escapeXml(post.summary[lang])}</description>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(`${blog.title} — ${site.name}`)}</title>
    <link>${blogUrl}</link>
    <description>${escapeXml(blog.description)}</description>
    <language>${localeTags[lang]}</language>
    <atom:link href="${blogUrl}/rss.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
