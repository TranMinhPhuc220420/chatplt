import type { Locale } from "@/i18n/config";

/**
 * Blog posts, newest first. Each slug needs `src/content/blog/<slug>.<locale>.mdx`
 * for every locale. Titles, summaries and takeaways live here (not in the
 * dictionaries) because they belong to the post, not to the site's UI copy.
 */

/** Category keys; labels and blurbs are translated in `dict.blog.categories`. */
export const blogCategories = ["engineering", "ai", "cloud", "career"] as const;
export type BlogCategory = (typeof blogCategories)[number];

/** Gradient per category, for topic cards and accents. */
export const categoryCovers: Record<BlogCategory, string> = {
  engineering:
    "radial-gradient(circle at 30% 30%, #00e0a4 0%, transparent 55%), radial-gradient(circle at 75% 80%, #3d7bff 0%, transparent 55%), linear-gradient(135deg, #003b33, #0b1f4d)",
  ai: "radial-gradient(circle at 20% 25%, #7b61ff 0%, transparent 55%), radial-gradient(circle at 85% 75%, #00c2ff 0%, transparent 55%), linear-gradient(135deg, #1b1446, #06243f)",
  cloud:
    "radial-gradient(circle at 75% 25%, #ff4f8b 0%, transparent 55%), radial-gradient(circle at 20% 80%, #ffb200 0%, transparent 55%), linear-gradient(135deg, #4a0f2e, #3d1d00)",
  career:
    "radial-gradient(circle at 70% 30%, #ffd84d 0%, transparent 55%), radial-gradient(circle at 25% 75%, #ff7a45 0%, transparent 55%), linear-gradient(135deg, #3a2a00, #4a1400)",
};

export interface PostMeta {
  slug: string;
  /** ISO date (YYYY-MM-DD), interpreted as UTC. */
  date: string;
  /** Last meaningful update, if any (ISO date). */
  updated?: string;
  category: BlogCategory;
  /** Free-form tags (technology names), shown on cards and searchable. */
  tags: readonly string[];
  /** Estimated reading time, in minutes. */
  readingMinutes: number;
  /** CSS background for the post's cover art (same style as project covers). */
  cover: string;
  title: Record<Locale, string>;
  summary: Record<Locale, string>;
  /** Three or so one-line takeaways, shown before the article. */
  takeaways: Record<Locale, readonly string[]>;
}

export const posts = [
  {
    slug: "rag-gemini-claude-workspace",
    date: "2026-11-24",
    updated: "2026-12-02",
    category: "ai",
    tags: ["Gemini", "Claude", "RAG", "Google Workspace", "FastAPI"],
    readingMinutes: 8,
    cover:
      "radial-gradient(circle at 20% 25%, #7b61ff 0%, transparent 50%), radial-gradient(circle at 85% 75%, #00c2ff 0%, transparent 55%), linear-gradient(135deg, #1b1446, #06243f)",
    title: {
      en: "Shipping RAG inside Google Workspace with Gemini and Claude",
      ja: "Gemini と Claude で Google Workspace に RAG を組み込む",
    },
    summary: {
      en: "What it took to move a retrieval-augmented assistant from demo to daily use for a Japanese support team.",
      ja: "検索拡張型アシスタントをデモから日本のサポートチームの日常業務へ移すまでに必要だったこと。",
    },
    takeaways: {
      en: [
        "Put the assistant where the team already works: a Gmail add-on beat a new app.",
        "Retrieval quality decided the outcome more than prompts or model choice.",
        "One typed interface let Gemini and Claude split the work and stay swappable.",
      ],
      ja: [
        "チームがすでに働いている場所に置く。新しいアプリより Gmail アドオン。",
        "成果を決めたのはプロンプトやモデルより、検索の品質だった。",
        "ひとつの型付きインターフェースで、Gemini と Claude が役割を分け、入れ替えも容易に。",
      ],
    },
  },
  {
    slug: "cloud-run-cold-starts",
    date: "2026-10-08",
    category: "cloud",
    tags: ["Cloud Run", "FastAPI", "Docker", "Performance"],
    readingMinutes: 6,
    cover:
      "radial-gradient(circle at 75% 25%, #ff4f8b 0%, transparent 50%), radial-gradient(circle at 20% 80%, #ffb200 0%, transparent 55%), linear-gradient(135deg, #4a0f2e, #3d1d00)",
    title: {
      en: "Taming Cloud Run cold starts for FastAPI",
      ja: "FastAPI on Cloud Run のコールドスタートを抑える",
    },
    summary: {
      en: "Five changes that took p95 latency on the first request from 4.1 s to under 900 ms.",
      ja: "初回リクエストの p95 レイテンシを 4.1 秒から 900 ミリ秒未満にした 5 つの変更。",
    },
    takeaways: {
      en: [
        "Measure cold and warm requests separately: averages hide cold starts.",
        "Lazy imports and a slim image did more than any instance setting.",
        "Keep a warm instance only on the customer-facing path.",
      ],
      ja: [
        "コールドとウォームを分けて測る。平均値はコールドスタートを隠す。",
        "遅延 import と軽量イメージが、どのインスタンス設定よりも効いた。",
        "温めておくのは顧客向けの経路だけ。",
      ],
    },
  },
  {
    slug: "typed-apis-fastapi-nextjs",
    date: "2026-08-19",
    category: "engineering",
    tags: ["FastAPI", "Next.js", "OpenAPI", "TypeScript"],
    readingMinutes: 6,
    cover:
      "radial-gradient(circle at 30% 30%, #00e0a4 0%, transparent 50%), radial-gradient(circle at 70% 75%, #3d7bff 0%, transparent 55%), linear-gradient(135deg, #003b33, #0b1f4d)",
    title: {
      en: "One schema, two languages: typed APIs from FastAPI to Next.js",
      ja: "ひとつのスキーマ、ふたつの言語：FastAPI から Next.js への型付き API",
    },
    summary: {
      en: "Generating TypeScript clients from OpenAPI so the frontend breaks at build time, not in production.",
      ja: "OpenAPI から TypeScript クライアントを生成し、本番ではなくビルド時に壊れるフロントエンドへ。",
    },
    takeaways: {
      en: [
        "Treat the OpenAPI schema from FastAPI as the single source of truth.",
        "Generate the TypeScript client in CI and type-check against it.",
        "Commit the schema so contract changes show up in code review.",
      ],
      ja: [
        "FastAPI が出力する OpenAPI スキーマを唯一の正とする。",
        "CI で TypeScript クライアントを生成し、それに対して型チェックする。",
        "スキーマをコミットし、契約の変更をレビューで見えるようにする。",
      ],
    },
  },
  {
    slug: "mentoring-interns",
    date: "2026-06-30",
    category: "career",
    tags: ["Mentoring", "Code review", "Teams"],
    readingMinutes: 5,
    cover:
      "radial-gradient(circle at 70% 30%, #ffd84d 0%, transparent 50%), radial-gradient(circle at 25% 75%, #ff7a45 0%, transparent 55%), linear-gradient(135deg, #3a2a00, #4a1400)",
    title: {
      en: "From first commit to confident pull request",
      ja: "最初のコミットから自信のあるプルリクエストへ",
    },
    summary: {
      en: "A lightweight playbook for mentoring interns on a small product team.",
      ja: "小さなプロダクトチームでインターンを育てるための軽量なプレイブック。",
    },
    takeaways: {
      en: [
        "Ship something real in the first week, however small.",
        "Climb a ladder of tasks, from obvious fixes to owning a bug end to end.",
        "Short daily check-ins catch blockers before they cost days.",
      ],
      ja: [
        "最初の週に、どんなに小さくても本物を出荷する。",
        "明らかな修正から、バグを最後まで担当するまで、タスクのはしごを上る。",
        "毎日の短いチェックインで、ブロッカーが日単位の損失になる前に拾う。",
      ],
    },
  },
] as const satisfies readonly PostMeta[];

export type PostSlug = (typeof posts)[number]["slug"];
export type Post = (typeof posts)[number];

export function getPost(slug: string): Post | undefined {
  return posts.find((p) => p.slug === slug);
}

/** Up to `count` other posts, same category first, then newest. */
export function relatedPosts(slug: string, count = 3): Post[] {
  const current = getPost(slug);
  const others: Post[] = posts.filter((p) => p.slug !== slug);
  if (!current) return others.slice(0, count);
  return [...others]
    .sort((a, b) => Number(b.category === current.category) - Number(a.category === current.category))
    .slice(0, count);
}

/** The next newer and next older post around `slug` (posts are newest first). */
export function adjacentPosts(slug: string): { newer?: Post; older?: Post } {
  const i = posts.findIndex((p) => p.slug === slug);
  if (i < 0) return {};
  return { newer: posts[i - 1], older: posts[i + 1] };
}
