# Liquid Glass Landing

A personal landing page with an Apple-inspired UI and a Liquid Glass effect.

**Stack:** Next.js 16 (App Router, Cache Components) · [AI SDK](https://ai-sdk.dev) 7 (chat) · React 19 · TypeScript · Tailwind CSS 4 · [liquid-glass-react](https://github.com/rdev/liquid-glass-react) 1.1 · [Motion](https://motion.dev) 15

## Run it

You need Node.js 20.9 or later (tested on 22).

```bash
npm install
cp .env.example .env.local   # optional: contact form keys, site URL
npm run dev                  # http://localhost:3000 → redirects to /en or /ja
npm run build                # production build (output: standalone)
npm run start:standalone     # serve the build the way Docker/Cloud Run does
npm run lint && npm run typecheck
npm run test:e2e             # Playwright, against the production build
```

To test the CSS fallback in Chrome (the surface Safari and Firefox get), open `http://localhost:3000/en?glass=off`.

## Make it yours

| What | Where |
|---|---|
| Name, handle, email, socials, project metadata (slug, metric, stack, year, cover) | `src/content/site.ts` |
| All UI copy, per language | `src/i18n/dictionaries/en.ts`, `ja.ts` (`ja` is type-checked against `en`, so a missing key fails the build) |
| Case study bodies | `src/content/projects/<slug>.<lang>.mdx` |
| Public URL (canonical, sitemap, OG) | `NEXT_PUBLIC_SITE_URL` |

The projects, metrics and case studies are **placeholders**. Replace them before publishing.

## Features

### Internationalization (EN / 日本語)

- Routes live under `app/[lang]`. Both locales are prerendered with `generateStaticParams`.
- `src/proxy.ts` redirects locale-less URLs (`/`, `/projects/x`). It prefers the `locale` cookie, which the language switcher sets, and then negotiates `Accept-Language`.
- Each page has `hreflang` alternates, and the sitemap lists every locale.
- The `not-found` page reads the locale with `next/root-params`.
- Japanese text gets `word-break: auto-phrase`, `line-break: strict`, a Japanese font stack and a smaller fluid hero size.
- The OG image fetches a Noto Sans JP subset for `/ja`. If that fetch fails, it falls back to English.

To add a locale, add it to `src/i18n/config.ts`, add a dictionary typed as `Dictionary`, then add the MDX files.

### Case studies (MDX)

- Each case study is at `/[lang]/projects/[slug]`. The page combines a hero, a facts row, the MDX body and a "next project" tile.
- Bodies are plain `.mdx` files compiled by `@next/mdx`. Typography is mapped in `src/mdx-components.tsx`.
- Unknown slugs return 404.
- In Japanese MDX, don't hard-wrap paragraphs. A line break renders as a space, which is wrong in Japanese.

### Contact form

The form is a Server Action (`src/lib/actions/contact.ts`) with `useActionState`, so it works before JS loads.

- Validates with zod on the server. Errors are localized and the form keeps the user's input.
- Has a honeypot field and a per-IP rate limit (in memory, per instance).
- Sends with [Resend](https://resend.com/docs/send-with-nextjs), using `replyTo` set to the visitor's address.

| Env var | Required | Notes |
|---|---|---|
| `RESEND_API_KEY` | prod | Without it, production shows a "not configured" message and development only logs the message. |
| `CONTACT_TO_EMAIL` | prod | Your inbox. |
| `CONTACT_FROM_EMAIL` | recommended | A sender on a domain you verified in Resend. Defaults to `onboarding@resend.dev`, which can only send to your own Resend account address. |
| `CONTACT_DRY_RUN=1` | — | Logs instead of sending. Tests use this. |
| `CONTACT_RATE_LIMIT` | — | Messages per IP per 10 min (default 5). Serverless instances don't share memory, so use Upstash or a WAF if you see abuse. |

### Theme (Auto / Light / Dark)

- The switch is in the footer and is stored in `localStorage` (`theme`).
- An inline script in `<head>` sets `html[data-theme]` before first paint, so the page doesn't flash.
- Auto follows `prefers-color-scheme`.
- The light sections (`canvas`, `ink` and similar tokens) adapt. The hero, features and glass stay dark by design.

### Analytics

`@vercel/analytics` is rendered only when `process.env.VERCEL` is set, so other hosts don't load a script that would 404. For Cloud Run, add GA4 or Plausible in `app/[lang]/layout.tsx`.

## Chat (RAG frontend)

`/[lang]/chat` is a ChatGPT/Claude-style chat UI, built as the frontend for an LLM + RAG backend. Until that backend exists, it talks to a **mock** route (`src/app/api/chat/route.ts`) that streams a fake retrieval step, sources and a Markdown answer. You don't need any API keys to run it.

**What's in the UI**

- **Sidebar:** history grouped by Today / Yesterday / Previous 7 days / Older. Each chat can be renamed or deleted. On mobile the sidebar is a drawer; on desktop it can be collapsed.
- **URLs:** `/chat` for a new chat, `/chat/<id>` once the first message is sent. Switching chats only changes the URL (History API), so the layout never remounts.
- **Messages:**
  - Markdown with GFM (tables, task lists) and code blocks with a copy button. No raw HTML is rendered, so model output can't inject markup.
  - A RAG status line ("Searching…" → "Searched 3 sources") and numbered source chips.
  - Copy, regenerate, stop and error-with-retry.
- **Composer:**
  - Auto-growing textarea. Enter sends, Shift+Enter adds a newline.
  - **IME-safe**, so Enter that confirms Japanese or Vietnamese input doesn't send.
  - Attachments: PDF, TXT, MD, DOCX, up to 5 files of 5 MB each.
- **Model picker:** Claude / Gemini / GPT. The choice is remembered and sent as `model` with every request.
- **Theming and i18n:** EN/JA, dark mode, `noindex`.

**Architecture**

| Piece | File |
|---|---|
| Layout + routing shell (sidebar, header, model picker) | `src/components/chat/ChatApp.tsx`, in `app/[lang]/chat/layout.tsx` |
| One conversation (`useChat` from `@ai-sdk/react`) | `src/components/chat/ChatThread.tsx` |
| Message rendering, sources, Markdown | `MessageView.tsx`, `Markdown.tsx` |
| Composer | `Composer.tsx` |
| History (localStorage, swappable for a server API) | `src/lib/chat/store.ts` |
| Message / data-part types | `src/lib/chat/types.ts` |
| Model aliases + API URL | `src/lib/chat/models.ts` |

### Connecting a real backend

The client uses the [AI SDK UI message stream protocol](https://ai-sdk.dev/docs/ai-sdk-ui/stream-protocol), which is plain SSE, so the backend can be anything. You have two options:

1. **Next.js route:** replace the mock in `app/api/chat/route.ts`. Retrieve, then `streamText(...)` and merge it into the same `createUIMessageStream` (see the AI SDK docs).
2. **FastAPI (or any server):** set `NEXT_PUBLIC_CHAT_API_URL=https://rag.example.com/api/chat` and enable CORS for the site origin.

**Request** (`POST`, JSON):

```jsonc
{
  "id": "conversation-id",
  "messages": [{ "id": "…", "role": "user", "parts": [{ "type": "text", "text": "…" }, { "type": "file", "mediaType": "application/pdf", "filename": "a.pdf", "url": "data:…" }] }],
  "trigger": "submit-message",   // or "regenerate-message"
  "messageId": "…",              // present when regenerating
  "model": "claude",             // app alias: map it to a provider model id server-side
  "locale": "en"
}
```

**Response:** headers `content-type: text/event-stream` and `x-vercel-ai-ui-message-stream: v1`. Send one `data: <json>\n\n` event per chunk, then `data: [DONE]\n\n`:

```text
data: {"type":"start","messageMetadata":{"model":"claude"}}
data: {"type":"data-retrieval","id":"retrieval","data":{"status":"searching","query":"…"}}
data: {"type":"source-document","sourceId":"doc-1","mediaType":"application/pdf","title":"Handbook","filename":"handbook.pdf"}
data: {"type":"source-url","sourceId":"web-1","url":"https://…","title":"…"}
data: {"type":"data-retrieval","id":"retrieval","data":{"status":"done","query":"…","count":2}}
data: {"type":"text-start","id":"t1"}
data: {"type":"text-delta","id":"t1","delta":"Hello"}
data: {"type":"text-end","id":"t1"}
data: {"type":"finish","finishReason":"stop"}
data: [DONE]
```

- Writing `data-retrieval` twice with the same `id` updates the same part in place.
- On failure, send `{"type":"error","errorText":"…"}`. The UI shows its own localized message and a retry.
- Stop works by aborting the HTTP request, so check for client disconnects and cancel the LLM call.

### Not built yet (next steps)

- Auth, plus server-side conversation storage, replacing `src/lib/chat/store.ts`.
- A real ingestion flow: upload to an endpoint that chunks and embeds, returning document ids. Today attachments are sent inline as data URLs and only their names are persisted.
- Inline citation markers (`[1]` linked to the source chips), editing a sent message, LLM-generated titles, syntax highlighting.

## Sections

| Section | Background | Notes |
|---|---|---|
| Nav | floating | Liquid glass capsule. Switches to dark text over light sections (`data-nav-theme`) unless the dark theme is active. Below `md` it opens a CSS-glass menu with a language row (Escape closes it). |
| Hero | gradient mesh | Entrance runs in CSS so the text paints on the first frame (good LCP). |
| Features | black + mesh | 6 glass cards. |
| Projects | canvas | Case study tiles with a glass info panel over cover art. Each links to its MDX page. |
| ScrollStory | canvas-alt | 400vh sticky scrub with a refracting lens. Static layout under reduced motion. |
| Footer | canvas-alt | Contact form, link columns, theme and language switches. |

## Deploy

**Cloudflare Workers** (via [OpenNext](https://opennext.js.org/cloudflare); config in `wrangler.jsonc` and `open-next.config.ts`):

```bash
npm run preview   # build + run the Worker locally on workerd (http://localhost:8787)
NEXT_PUBLIC_SITE_URL=https://chatplt.<subdomain>.workers.dev npm run deploy
npx wrangler secret put RESEND_API_KEY     # also CONTACT_TO_EMAIL, CONTACT_FROM_EMAIL
```

Or connect the repo in the dashboard (**Workers → chatplt → Settings → Builds**): build command `npx opennextjs-cloudflare build`, deploy command `npx opennextjs-cloudflare deploy`, build variables `NEXT_PUBLIC_SITE_URL` and `NODE_VERSION=22`. Every push to `main` then deploys.

Caveats on Workers today:

- Partial Prerendering "resume" is not supported, so dynamic segments must prerender a complete shell. That is why the chat UI reads its URL on the client (`src/lib/chat/location.ts`) and layouts use static `metadata`. Locale-specific metadata lives in pages.
- The incremental cache is static assets only (no revalidation). Switch to the R2 cache in `open-next.config.ts` if you add `revalidate`.
- Local secrets for `npm run preview` go in `.dev.vars` (git-ignored).

**Vercel**:

1. Import the repo.
2. Set `NEXT_PUBLIC_SITE_URL`, `RESEND_API_KEY`, `CONTACT_TO_EMAIL` and `CONTACT_FROM_EMAIL`.
3. Deploy.

Analytics turns on automatically once you enable it in the dashboard.

**Google Cloud Run** (multi-stage `Dockerfile`, non-root, port 8080):

```bash
gcloud run deploy liquid-glass-landing \
  --source . --region asia-northeast1 --allow-unauthenticated \
  --set-build-env-vars NEXT_PUBLIC_SITE_URL=https://yourname.dev \
  --set-env-vars CONTACT_TO_EMAIL=you@example.com,CONTACT_FROM_EMAIL="Portfolio <hello@yourname.dev>" \
  --set-secrets RESEND_API_KEY=resend-api-key:latest
```

`NEXT_PUBLIC_*` values are inlined at build time, so pass the site URL as a build arg (`docker build --build-arg NEXT_PUBLIC_SITE_URL=…`) or as a build env var. Store the Resend key in Secret Manager.

## Testing & CI

- `e2e/chat.spec.ts` covers:
  - sending, streaming and sources
  - URL and reload persistence
  - IME Enter
  - stop, error and retry
  - rename and delete
  - unknown id, mobile drawer, and API validation
- `e2e/landing.spec.ts` (Playwright) runs on desktop Chromium and a Pixel 7. Every test fails on any console error or hydration warning. It covers:
  - both locales, the `Accept-Language` and cookie redirects, and the language switch keeping the path
  - localized 404s
  - liquid vs `?glass=off` fallback, and the ghost copy staying out of the tab order
  - reduced-motion story
  - MDX case study, plus 404 for unknown slugs
  - Japanese OG image
  - theme persistence
  - contact validation and dry-run send
  - mobile menu and Escape
- The e2e web server is `scripts/start-standalone.mjs`, the same standalone output the Docker image runs.
- `.github/workflows/ci.yml` runs lint → typecheck → build → Playwright on every push and PR. The report is uploaded when a run fails.

## Project layout

```
src/
├── proxy.ts                     # Locale redirect (cookie → Accept-Language)
├── mdx-components.tsx           # MDX → Apple-style typography
├── app/
│   ├── globals.css              # Tokens (@theme), dark mode, JA typography, glass fallback, keyframes
│   ├── robots.ts / sitemap.ts / icon.svg
│   ├── api/chat/route.ts        # Mock RAG stream (AI SDK UI message protocol)
│   └── [lang]/
│       ├── layout.tsx           # Root layout: <html lang>, metadata + hreflang, theme boot script, analytics
│       ├── page.tsx             # Home composition
│       ├── opengraph-image.tsx  # 1200×630 OG image (Noto Sans JP for /ja)
│       ├── not-found.tsx        # Localized 404 (next/root-params)
│       ├── [...rest]/page.tsx   # Routes unknown paths to the localized 404
│       ├── projects/[slug]/page.tsx   # MDX case study
│       └── chat/                # layout.tsx (ChatApp), page.tsx, [id]/page.tsx
├── content/
│   ├── site.ts                  # Personal details + project metadata
│   └── projects/*.{en,ja}.mdx   # Case study bodies
├── i18n/
│   ├── config.ts                # Locales, names, BCP-47 tags
│   ├── dictionaries.ts          # server-only loader
│   ├── dictionaries/en.ts, ja.ts
│   └── format.ts                # {placeholder} interpolation (strings or React nodes)
├── components/
│   ├── glass/                   # GlassSurface (core), GlassNav, GlassButton, GlassCard
│   ├── sections/                # Hero, Features, Projects, ScrollStory, Footer
│   ├── chat/                    # ChatApp, ChatSidebar, ChatThread, MessageView, Markdown, Composer, icons
│   ├── contact/ContactForm.tsx
│   ├── theme/ThemeSwitch.tsx
│   ├── i18n/LocaleSwitch.tsx
│   ├── motion/                  # Reveal, MotionProvider
│   ├── visuals/                 # MeshBackdrop, CoverArt
│   └── SkipLink.tsx
├── hooks/                       # useLiquidGlassSupport, useMediaQuery, usePrefersReducedMotion, useTheme
└── lib/
    ├── actions/contact.ts       # Server Action: validate, rate limit, send
    ├── chat/                    # types, models, store (localStorage), useChatModel
    ├── contact.ts               # zod schema + form state types
    ├── theme.ts                 # Theme storage key + boot script
    ├── cn.ts, motion.ts
e2e/                             # Playwright specs + fixtures
scripts/start-standalone.mjs     # Runs the standalone build locally
Dockerfile, .dockerignore, .env.example, .github/workflows/ci.yml
```

## Glass props

Every glass component goes through `GlassSurface`. Pass these props to it, or change the defaults in `GlassButton`, `GlassCard` and `GlassNav`.

| Prop | Default | Effect |
|---|---|---|
| `displacementScale` | `70` | How strongly the edges bend what is behind them. 40–90 looks good. Halved when `overLight`. |
| `blurAmount` | `0.0625` | Frost. Blur in px = `4 + blurAmount × 32` (`12 + …` when `overLight`). |
| `saturation` | `140` | Backdrop saturation, in %. |
| `aberrationIntensity` | `2` | Chromatic aberration (color fringing) at the edges. |
| `elasticity` | `0.15` | How far the glass stretches toward the cursor. `0` = rigid. Forced to `0` under reduced motion. |
| `cornerRadius` | `999` | Radius in px. `999` gives a pill. |
| `mode` | `"standard"` | `"standard"`, `"polar"`, `"prominent"` or `"shader"` (most accurate, least stable). |
| `overLight` | `false` | For bright backdrops: dark tint and a stronger shadow. |
| `mouseContainer` | glass itself | A ref to the element whose mouse movement drives the effect. The hero uses the whole section. |
| `interactive` | `false` | Shows the library's hover and press highlights. |
| `tone` | `"dark"` | `GlassSurface` only. Text color and fallback tint: `dark` gives white text, `light` gives ink text. |
| `tintClassName` | — | `GlassSurface` only. Tailwind background tint, e.g. `bg-accent/60`. |
| `liquid` | `"always"` | `GlassSurface` only. `"desktop"` uses the CSS fallback on small or touch screens, to save GPU. Cards and project panels use it. |

Example:

```tsx
<GlassSurface cornerRadius={32} displacementScale={90} mode="prominent" elasticity={0.2}>
  <div className="px-8 py-6">Content</div>
</GlassSurface>
```

## Technical notes

- **SSR:** `liquid-glass-react` reads `navigator` while it renders, so it is loaded with `next/dynamic({ ssr: false })`. The server and the first client render output only the CSS fallback, so there is no hydration mismatch.
- **Layout:** the library positions each of its layers with `top/left: 50%` and `translate(-50%, -50%)`. `GlassSurface` renders the content once in normal flow (the "ghost") to reserve space. It then overlays the liquid layers at the measured size and makes the ghost `invisible` and `inert`.
- **Browser support:** full refraction needs Chromium. Safari, Firefox and iOS browsers get `.glass-fallback`: `backdrop-filter: blur() saturate()` with inset highlights.
- **Pitfalls:**
  - Don't animate `opacity` or `filter` on an ancestor of a glass surface. It creates a new backdrop root, so the glass loses its background. `Reveal fade={false}` moves its content without fading it.
  - Don't `scale` an ancestor either. The library measures itself with `getBoundingClientRect`.
  - When no ancestor is composited, Chromium paints the refracted backdrop as a square box, ignoring the corner radius. `GlassSurface` prevents this with `will-change: transform` on its wrapper.
  - A `backdrop-filter` element inside the animated nav `<header>` lost its blur, so the mobile menu is rendered outside it.
- **Reduced motion:** `MotionConfig reducedMotion="user"` is set globally. CSS animations are switched off. `ScrollStory` falls back to a static stacked layout, and glass elasticity is set to 0.
- **Performance:** each glass surface is an SVG filter combined with a backdrop filter. Desktop renders 13. Phones render 4 (nav, 2 CTAs, story lens); cards use CSS glass there.
- **Lighthouse** (production build, local):

  | | Performance | Accessibility | Best practices | SEO |
  |---|---|---|---|---|
  | Desktop (`/en`, `/ja`, case study) | 100 | 100 | 100 | 100 |
  | Mobile, devtools throttling | 92 | 100 | 100 | 100 |

  Lighthouse's default *simulated* mobile run reports about 80, with LCP around 3 s. Its model, run on localhost, puts all the JS on the LCP path. The measured LCP equals FCP, because the hero text paints on the first frame.
