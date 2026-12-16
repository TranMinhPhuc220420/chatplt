# Liquid Glass Landing

A personal landing page with an Apple-inspired UI and a Liquid Glass effect.

**Stack:** Next.js 16 (App Router, Cache Components) · [AI SDK](https://ai-sdk.dev) 7 (chat) · React 19 · TypeScript · Tailwind CSS 4 · [Liquid Glass UI](https://liquidglass.onemorethink.dev/docs) 3.4 (beta, vendored) · [Motion](https://motion.dev) 15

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
npm run test:unit            # node --test on pure helpers (Node 22.18+)
npm run check:site           # exit 1 while src/content/site.ts has placeholders
```

Glass draws with WebGL2 in every current browser. On first load, glass buttons and links stay hidden until their first frame and then fade in as glass (`GlassGate`, at most 1.5 s); cards and controls mounted later cross-fade from their CSS look instead. Without WebGL2 each component keeps its plain CSS look.

## Make it yours

| What | Where |
|---|---|
| Name, handle, email, socials, project metadata (slug, metric, stack, year, cover) | `src/content/site.ts` |
| All UI copy, per language | `src/i18n/dictionaries/en.ts`, `ja.ts` (`ja` is type-checked against `en`, so a missing key fails the build) |
| Case study bodies | `src/content/projects/<slug>.<lang>.mdx` |
| Blog posts: metadata (slug, date, category, reading time, cover, title/summary per locale) | `src/content/blog.ts` |
| Blog post bodies | `src/content/blog/<slug>.<lang>.mdx` |
| Public URL (canonical, sitemap, OG) | `PRODUCTION_URL` in `src/content/site.ts`; `NEXT_PUBLIC_SITE_URL` overrides it. Without either, a production build would use the placeholder; `next dev` uses localhost (`src/content/site-url.ts`) |
| Privacy policy and terms (plain-language starting point, not legal advice: review before launch); bump the date when either changes | `legal` in each dictionary, `src/content/legal.ts` |

The projects, metrics, case studies and blog posts are **placeholders**. Replace them before publishing. Every production build prints a warning while `site.ts` still has template values ("Your Name", `example.com`, bare social links); set `SITE_CHECK=strict` (for example as a Workers Builds variable on `main`) to fail the build instead, and run `npm run check:site` before a RAG ingest.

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

### Blog (MDX)

Modeled on Apple Newsroom.

- `/[lang]/blog`
  - Hero on a night mesh: headline, a stats card (articles, topics, minutes of reading, last update) and a bento of the featured post plus the next two.
  - "Explore by topic" cards with counts and blurbs.
  - "All articles": search (title, summary, topic, tags) and topic chips. The topic lives in the URL hash (`#topic-ai`), so topic cards and shared links open the grid filtered.
  - An archive grouped by year, then an RSS / contact band.
- `/[lang]/blog/[slug]`
  - Reading progress bar, full-bleed cover with a glass title panel (topic, reading time, author, published / updated dates) and a facts row.
  - "Key takeaways" before the body; a sticky table of contents with scroll-spy (a collapsible box on small screens); a sticky share rail on wide screens.
  - After the body: tags, share, author card, newer / older article, "Keep reading" and a CTA.
- MDX extras, available in every MDX file: `<Callout type="note|tip|warning" title="…">` and `<Stats items={[{ value, label }]} />`. `h2`/`h3` get ids and hover anchors; the table of contents lists the `h2`s.
- `/[lang]/blog/rss.xml`: an RSS 2.0 feed per locale, prerendered at build time.
- Posts emit `BlogPosting` JSON-LD and are listed in the sitemap with their dates. Unknown slugs return a real 404 (`src/proxy.ts`).

To add a post, add an entry at the top of `posts` in `src/content/blog.ts` (newest first; the first is featured): slug, date, optional `updated`, category, tags, reading time, cover, and per-locale title, summary and takeaways. Then add one `.mdx` file per locale. Category labels and blurbs are in `dict.blog.categories`.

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

`/[lang]/chat` is a ChatGPT/Claude-style chat UI for an LLM + RAG backend that answers questions about the site owner from the blog and case studies. On Cloudflare, `/api/chat` (`src/app/api/chat/route.ts`) proxies to the [chatplt-backend](https://github.com/TranMinhPhuc220420/chatplt-backend) Worker. Everywhere else (`next dev`, e2e tests) it serves a **mock** that streams a fake retrieval step, sources and a Markdown answer, so you don't need any API keys to run it.

**What's in the UI**

- **Sidebar:** history grouped by Pinned / Today / Yesterday / Previous 7 days / Older, with search. Each chat's "…" menu can pin or unpin it, rename it, copy its link, export it as Markdown, or delete it (delete asks for confirmation in a dialog). Pins are stored with the history and never fall off its 100-chat cap. The open chat is kept scrolled into view, and opening an old chat doesn't move it to the top. On mobile the sidebar is a drawer; on desktop it can be collapsed.
- **Header (desktop):** a "…" menu for the open chat (pin, copy link, export as Markdown) and the keyboard shortcuts. On phones the same actions are in the chat's sidebar menu.
- **Export and links:** the Markdown export has the title, the date, each turn under "You" / "Assistant", attachment names and numbered sources. A copied link opens the chat on the same device only, since history is in localStorage.
- **Ask about this page:** every case study and blog post ends with an "Ask the assistant" box: a button ("Ask about this project / article") and three suggested questions that name the page. Each is a plain link to `/[lang]/chat?q=…`; the chat types the question into the composer, focuses it and drops `q` from the URL, but never sends on its own (`src/components/chat/AskAssistant.tsx`, `src/lib/chat/prompt-link.ts`, copy in `askAssistant` of each dictionary). `q` is ignored on an open conversation and capped at 1000 characters.
- **URLs:** `/chat` for a new chat, `/chat/<id>` once the first message is sent. Switching chats only changes the URL (History API), so the layout never remounts.
- **Messages:**
  - Markdown with GFM (tables, task lists) and code blocks with a copy button. No raw HTML is rendered, so model output can't inject markup.
  - **Syntax highlighting** for fenced code, from a tiny built-in tokenizer (`src/lib/chat/highlight.ts`, no shiki/prism, so the Workers bundle stays small). Colours work in light and dark.
  - A RAG status line ("Searching…" → "Searched 3 sources") and numbered source chips.
  - **Inline citations:** `[1]`, `[2]`… in an answer become small chips linked to the matching source chip (focus + highlight, named e.g. "Source 1: Product handbook"). Only numbers with a matching source are linked; code is left alone (`src/lib/chat/citations.ts`, a remark plugin).
  - Copy, regenerate, stop and error-with-retry.
  - **👍 / 👎 on answers:** toggle buttons (`aria-pressed`); pressing the chosen one again takes the rating back. Ratings are stored with the conversation (dropped when an answer is regenerated away), fired as a `chat:feedback` window event, and handed to a `FeedbackAdapter` that is a no-op until the backend has `POST /feedback` (`src/lib/chat/feedback.ts`: call `setFeedbackAdapter`).
  - **Edit a sent message:** Edit opens it inline (Enter saves, Shift+Enter adds a newline, Esc cancels, IME-safe). Saving keeps its attachments, drops everything after it and regenerates (`sendMessage({ text, files, messageId })`).
  - **Scrolling:** the thread follows the stream only while you're at the bottom. Scrolling up (wheel, touch, keys) stops following at once; a "Scroll to latest" button appears, with a dot when new content arrived below.
- **Composer:**
  - Auto-growing textarea. Enter sends, Shift+Enter adds a newline.
  - **IME-safe**, so Enter that confirms Japanese or Vietnamese input doesn't send.
  - Attachments: PDF, TXT, MD, DOCX, up to 5 files of 5 MB each. Pick them with the paperclip, drop them anywhere on the chat (an overlay shows the drop target), or paste them. All three go through the same validation and the same "skipped" message.
- **Keyboard shortcuts** (⌘ on Apple platforms, Ctrl elsewhere; the list is in a dialog from <kbd>⌘/Ctrl</kbd>+<kbd>/</kbd>, the header menu or the account menu):

  | Keys | Action |
  |---|---|
  | ⌘/Ctrl + Shift + O | New chat |
  | ⌘/Ctrl + K | Search chats (opens the sidebar or drawer) |
  | / | Focus the message box (when not typing in another field) |
  | Esc | Stop generating (not while a dialog, menu or the drawer has it) |
  | ⌘/Ctrl + / | Show the shortcuts |
- **Model picker:** Claude / Gemini / GPT, limited to `NEXT_PUBLIC_CHAT_MODELS` when set (e.g. `gemini`). The choice is remembered and sent as `model` with every request; a remembered model that is no longer offered resets to the first one.
- **Theming and i18n:** EN/JA, dark mode, `noindex`.

**Architecture**

| Piece | File |
|---|---|
| Layout + routing shell (sidebar, header, model picker) | `src/components/chat/ChatApp.tsx`, in `app/[lang]/chat/layout.tsx` |
| One conversation (`useChat` from `@ai-sdk/react`) | `src/components/chat/ChatThread.tsx` |
| Message rendering, sources, Markdown, inline editing | `MessageView.tsx`, `Markdown.tsx`, `MessageEditor.tsx` |
| Citation remark plugin, code highlighter | `src/lib/chat/citations.ts`, `src/lib/chat/highlight.ts` |
| Composer (validation, paste, drop target for files) | `Composer.tsx` |
| Shortcuts dialog, Markdown export, shell icons | `ShortcutsDialog.tsx`, `ExportMarkdown.ts`, `shell-icons.tsx` |
| History (localStorage, swappable for a server API) | `src/lib/chat/store.ts` |
| Message / data-part types | `src/lib/chat/types.ts` |
| Model aliases + API URL | `src/lib/chat/models.ts` |

### Connecting a real backend

The client uses the [AI SDK UI message stream protocol](https://ai-sdk.dev/docs/ai-sdk-ui/stream-protocol), which is plain SSE, so the backend can be anything.

**The default: `chatplt-backend` on Cloudflare.** Deploy [chatplt-backend](https://github.com/TranMinhPhuc220420/chatplt-backend) (its README covers Supabase, ingest and secrets), then deploy this site. `wrangler.jsonc` binds it as `CHAT_BACKEND`, and `/api/chat` then:

- validates the body, replaces `file` parts in all but the last user message with `[attached: name]` (the client resends every attachment each turn),
- forwards the visitor IP from `cf-connecting-ip` as `x-client-ip` (the backend rate-limits on a salted hash of it),
- streams the backend's response through unchanged, and turns a JSON error from it (`rate_limited`, `payload_too_large`, …) into a stream `error` so the UI shows its error state.

A deployment on Cloudflare **without** the binding answers with a stream `error` (`internal_error`) and logs `[chat] CHAT_BACKEND service binding is missing`, so a misconfigured production never shows mock answers to visitors. `CHAT_MOCK=1` serves the mock even when the binding exists; PR previews set it (`wrangler.jsonc` › `previews.vars`) because their URLs are public and their service bindings reach the production backend, which would spend its quota. The rules live in `src/lib/chat/mode.ts`. The backend may also send a `data-attachments` part, `{ skipped: [{ filename, mediaType, reason }] }`, listing files it answered without (`reason`: `too_large`, `total_too_large`, `unsupported_type`, `not_inline`, `unreadable`, `text_limit`); its type is in `src/lib/chat/types.ts`.

Set the build variable `NEXT_PUBLIC_CHAT_MODELS` to the backend's `ENABLED_MODELS` (`gemini` on the free tier) so the picker only offers models that work. Off Cloudflare (`next dev`, the standalone server used by e2e), the mock answers.

Other options:

1. **Next.js route:** replace the proxy in `app/api/chat/route.ts`. Retrieve, then `streamText(...)` and merge it into the same `createUIMessageStream` (see the AI SDK docs).
2. **FastAPI (or any server):** set `NEXT_PUBLIC_CHAT_API_URL=https://rag.example.com/api/chat` and enable CORS for the site origin.

**Request** (`POST`, JSON):

```jsonc
{
  "id": "conversation-id",
  "messages": [{ "id": "…", "role": "user", "parts": [{ "type": "text", "text": "…" }, { "type": "file", "mediaType": "application/pdf", "filename": "a.pdf", "url": "data:…" }] }],
  "trigger": "submit-message",   // or "regenerate-message"
  "messageId": "…",              // present when regenerating, or when an edited user message is resent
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
- Cite sources in the answer text as `[1]`, `[2]`…, numbered in the order the `source-*` chunks were sent; the UI links them to the source chips.
- On failure, send `{"type":"error","errorText":"…"}`. The UI shows its own localized message and a retry.
- Stop works by aborting the HTTP request, so check for client disconnects and cancel the LLM call.

### Not built yet (next steps)

- Server-side conversation storage per signed-in user, replacing `src/lib/chat/store.ts` (sign-in exists: see below).
- A real ingestion flow: upload to an endpoint that chunks and embeds, returning document ids. Today attachments are sent inline as data URLs and only their names are persisted.
- LLM-generated titles.

## Sign in / sign up

`/[lang]/sign-in` and `/[lang]/sign-up` share one shell (`app/[lang]/(auth)/layout.tsx` → `AuthShell`), so switching between them only changes the URL: the card's height springs to the other form, the glass tab's lens slides across and the content cross-fades through a blur.

**The signature moments**

- **Lens showcase** (desktop, `LensShowcase.tsx`): a clear dome of glass follows the pointer over the headline and magnifies what it passes. Only the lens moves, so the glass never re-reads the page (`followGlass`, no `live`). Static under reduced motion and on touch.
- **Sign-in sweep** (`GlassActionButton` with `sweep`): the arrow droplet melts into the button while the Server Action runs, the page leans towards it, then a band in the site's mesh colours crosses the screen with the chat already behind it. Without WebGL2, view transitions or with reduced motion it simply navigates.
- **Liquid password meter** (`PasswordMeter.tsx`): a tube that fills and changes colour with strength, with the rules ticking off underneath.

**How it works**

| Piece | File |
|---|---|
| Server Actions (`signIn`, `signUp`, `signOut`): zod validation, rate limit, honeypot | `src/lib/actions/auth.ts` |
| Schemas, error codes, password rules | `src/lib/auth/schema.ts` |
| Session: HMAC-SHA256-signed, httpOnly cookie (Web Crypto, so it runs on Workers) | `src/lib/auth/session.ts` |
| Password hashing: PBKDF2-SHA256, 100k iterations (the Workers maximum) | `src/lib/auth/crypto.ts` |
| User store: D1 on Cloudflare, in-memory elsewhere (development, demos, tests) | `src/lib/auth/users.ts`, `migrations/` |
| `GET /api/auth/session` for prerendered pages (chat header, signed-in notice) | `src/app/api/auth/session/route.ts` |
| Avatar menu with sign out in the chat header | `src/components/chat/AccountMenu.tsx` |

- With JS, the button calls the action itself (so it can play the sweep) and the form never posts. Before JS loads, the same form posts to the action and the action redirects.
- Errors are localized per field; an unknown email and a wrong password get the same message and take the same time.

| Env var | Required | Notes |
|---|---|---|
| `AUTH_SECRET` | prod | 32+ characters (`openssl rand -base64 32`). Development uses a fixed key. |
| `AUTH_DEMO=1` | — | Lets a production server **without** D1 (standalone, Docker, Cloud Run) use the in-memory store. Accounts vanish on restart and aren't shared between instances. Ignored where `AUTH_DB` is bound. |
| `AUTH_RATE_LIMIT` | — | Attempts per IP per 10 min (default 10), per instance. |

**Where accounts live**

| Where it runs | Store |
|---|---|
| Cloudflare production | D1 `chatplt-users` (binding `AUTH_DB` in `wrangler.jsonc`) |
| Cloudflare previews (PRs) | D1 `chatplt-users-preview`, shared by all previews (`previews.d1_databases`) |
| `next dev`, e2e, standalone with `AUTH_DEMO=1` | Server memory |
| Standalone / Docker in production without `AUTH_DEMO` | None: sign-in reports "not configured" |

Schema changes are SQL files in `migrations/`. Apply them before deploying the code that needs them (your token needs **D1 Edit**):

```bash
npx wrangler d1 migrations apply chatplt-users --remote                     # production
npx wrangler d1 migrations apply chatplt-users-preview --remote \
  --config wrangler.preview-migrations.jsonc                                # previews
npx wrangler d1 migrations apply chatplt-users --local                      # `npm run preview` (local workerd)
```

`AUTH_SECRET` on Workers is a secret: `npx wrangler secret put AUTH_SECRET` (production) and `npx wrangler preview base-config secret put AUTH_SECRET` (previews).

**Still missing:** another database for non-Cloudflare hosts (implement `UserStore`), or swap the whole layer for an auth library (Auth.js, Better Auth, Firebase Auth). Also: email verification, password reset, OAuth, and route protection for the chat (it shows who is signed in but doesn't require it).

## Sections

| Section | Background | Notes |
|---|---|---|
| Nav | floating | Glass capsule (`GlassCard`). Text follows the tone the glass settles on over each section. Below `md` it opens a glass menu with a language row (Escape closes it). |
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
- `e2e/auth.spec.ts` covers the tab morph (same document), JA copy, server validation, the password meter, sign up → chat → sign out, a taken email and a wrong password, sign in, and the no-JS form post. The sweep is WebGL, so those tests are marked slow.
- `e2e/landing.spec.ts` (Playwright) runs on desktop Chromium and a Pixel 7. Every test fails on any console error or hydration warning. It covers:
  - both locales, the `Accept-Language` and cookie redirects, and the language switch keeping the path
  - localized 404s
  - glass drawing in WebGL, with its canvas kept out of the accessibility tree
  - reduced-motion story
  - MDX case study, plus 404 for unknown slugs
  - Japanese OG image
  - theme persistence
  - contact validation and dry-run send
  - mobile menu and Escape
- `e2e/feedback.spec.ts` covers 👍 / 👎: toggling, switching, persistence across reloads, the event payload, JA labels and regenerate dropping the rating.
- `e2e/ask.spec.ts` covers the "Ask the assistant" box: button and suggested question → typed (not sent) in the composer, `q` removed from the URL, EN and JA, new chat clears it, open chats ignore it.
- `e2e/seo.spec.ts` checks that sitemap, robots, RSS, canonical, hreflang and og tags never point at localhost (the e2e build sets no `NEXT_PUBLIC_SITE_URL`).
- `tests/unit/*.test.ts` (`npm run test:unit`, Node's built-in runner, no extra dependency) cover the pure helpers: site URL resolution, the placeholder check, client IP extraction, chat prompt links, feedback in the history store, how `/api/chat` picks the backend or the mock, and the `wrangler.jsonc` settings it depends on.
- The e2e web server is `scripts/start-standalone.mjs`, the same standalone output the Docker image runs.
- `.github/workflows/ci.yml` runs lint → typecheck → unit tests → build → Playwright on every push and PR. The report is uploaded when a run fails.

## Project layout

```
src/
├── proxy.ts                     # Locale redirect (cookie → Accept-Language)
├── mdx-components.tsx           # MDX → Apple-style typography
├── app/
│   ├── globals.css              # Tokens (@theme), dark mode, JA typography, glass fallback, keyframes
│   ├── robots.ts / sitemap.ts / icon.svg
│   ├── api/chat/route.ts        # Mock RAG stream (AI SDK UI message protocol)
│   ├── api/auth/session/route.ts # Who is signed in (for prerendered pages)
│   └── [lang]/
│       ├── layout.tsx           # Root layout: <html lang>, metadata + hreflang, theme boot script, analytics
│       ├── page.tsx             # Home composition
│       ├── opengraph-image.tsx  # 1200×630 OG image (Noto Sans JP for /ja)
│       ├── not-found.tsx        # Localized 404 (next/root-params)
│       ├── [...rest]/page.tsx   # Routes unknown paths to the localized 404
│       ├── projects/[slug]/page.tsx   # MDX case study
│       ├── blog/page.tsx        # Blog index (featured + filterable grid)
│       ├── blog/[slug]/page.tsx # Blog post (MDX)
│       ├── blog/rss.xml/route.ts # RSS feed per locale
│       ├── (auth)/              # layout.tsx (AuthShell), sign-in/, sign-up/
│       └── chat/                # layout.tsx (ChatApp), page.tsx, [id]/page.tsx
├── content/
│   ├── site.ts                  # Personal details + project metadata
│   ├── blog.ts                  # Blog post metadata + categories
│   ├── blog/*.{en,ja}.mdx       # Blog post bodies
│   └── projects/*.{en,ja}.mdx   # Case study bodies
├── i18n/
│   ├── config.ts                # Locales, names, BCP-47 tags
│   ├── dictionaries.ts          # server-only loader
│   ├── dictionaries/en.ts, ja.ts
│   └── format.ts                # {placeholder} interpolation (strings or React nodes)
├── components/
│   ├── liquid-glass/            # Liquid Glass UI kit, vendored verbatim (do not edit)
│   ├── glass/                   # Site wrappers on the kit: GlassNav, GlassButton, GlassCard
│   ├── sections/                # Hero, Features, Projects, ScrollStory, Footer
│   ├── blog/                    # Post cards, BlogIndex (search + topics), ShareBar, TableOfContents, ReadingProgress, MDX extras
│   ├── chat/                    # ChatApp, ChatSidebar, ChatThread, MessageView, Markdown, Composer, icons
│   ├── auth/                    # AuthShell, AuthForm, LensShowcase, PasswordMeter
│   ├── contact/ContactForm.tsx
│   ├── theme/ThemeSwitch.tsx
│   ├── i18n/LocaleSwitch.tsx
│   ├── motion/                  # Reveal, MotionProvider
│   ├── visuals/                 # MeshBackdrop, CoverArt
│   └── SkipLink.tsx
├── hooks/                       # useMediaQuery, usePrefersReducedMotion, useTheme
└── lib/
    ├── actions/contact.ts       # Server Action: validate, rate limit, send
    ├── actions/auth.ts          # Server Actions: sign in, sign up, sign out
    ├── auth/                    # schema, session cookie, hashing, user store, useSession
    ├── rate-limit.ts            # Per-instance sliding-window limiter
    ├── chat/                    # types, models, store (localStorage), useChatModel
    ├── contact.ts               # zod schema + form state types
    ├── theme.ts                 # Theme storage key + boot script
    ├── cn.ts, motion.ts
e2e/                             # Playwright specs + fixtures
scripts/start-standalone.mjs     # Runs the standalone build locally
Dockerfile, .dockerignore, .env.example, .github/workflows/ci.yml
```

## Glass (Liquid Glass UI)

The glass comes from [Liquid Glass UI](https://liquidglass.onemorethink.dev/docs) (MIT, [repo](https://github.com/bilalgursen/liquid-glass)). It is a set of React components drawn by one shared WebGL2 context. They are copy-paste components, not an npm package: the files live in `src/components/liquid-glass/`.

- **Do not edit the kit.** Its look lives in exact shader constants. Customise through props and classes. ESLint ignores the folder.
- **Update it** by re-copying the folder from the registry (`npx shadcn@4.24.1 add https://liquidglass.onemorethink.dev/r/liquid-glass.json`, or by hand from the repo). It needs `@ui-sdk/core` and `@ui-sdk/react` at the exact versions in `package.json`.
- **Docs for agents:** https://liquidglass.onemorethink.dev/llms-full.txt

Where it is used:

| Site component | Kit component | Notes |
|---|---|---|
| `GlassButton` (hero CTAs, "Hire me") | `GlassButton asChild` | Keeps a real `<a>`. `primary` is tinted `bg-accent`; `secondary` is clear glass. |
| `GlassCard` (feature cards) | `GlassCard` | Frosted; text colour follows the glass tone. |
| `GlassNav`, mobile menu | `GlassCard` | `followGlass()` keeps the glass on the header while it slides in. |
| Project tiles, case study hero | `GlassCard` | |
| Story lens | `GlassCard live blur={0}` | `live`: the stage moves under it on scroll. |
| Chat header, composer, suggestions (`GlassIconButton`) | `GlassButton` | Icon buttons are 40/48 px squares. Send, stop and retry are tinted `bg-ink`. |
| Chat model picker | `GlassSelect` | Keyboard and screen-reader support come from the kit. |
| Chat row menu (rename, delete) | `GlassDropdownMenu` | |
| Delete confirmation | `GlassDialog` | Replaces `window.confirm()`. |

Rules of thumb:

- The glass paints its backdrop from the DOM. It sees colours, linear and radial gradients, images, text, borders and inline SVG. It does **not** see CSS filters, rotation, conic gradients or pseudo-elements. That is why `MeshBackdrop` has no `blur()` and the story stage slides instead of rotating.
- Something that moves behind glass needs `live` (it then redraws every frame while on screen). Keep backdrops still where you can.
- An ancestor that moves the glass (a spring, a slide-in) should call `followGlass(element)` when the move starts. `Reveal` does this for you.
- Keep separate glass buttons 8 px or more apart, or they melt into one body.

## Technical notes

- **SSR:** the kit's files are client components. The server renders each one with its CSS look, and the WebGL glass replaces it after hydration, so there is no mismatch.
- **First frame:** `<body data-glass-gate>` hides glass controls until they draw; `components/glass/GlassGate.tsx` marks each one `data-glass-shown` when it does and lifts the gate once all on screen have drawn (1.5 s at most, at once without WebGL2; `<noscript>` keeps them visible). Opacity is on the control, never an ancestor, because the kit leaves transparent elements out of its picture of the page.
- **Theme:** `dark:` is a custom variant that follows `<html data-theme>` (and the OS when no theme is pinned), so the kit's CSS fallback matches the theme switch.
- **Reduced motion:** `MotionConfig reducedMotion="user"` is set globally. CSS animations are switched off. `ScrollStory` falls back to a static stacked layout, and the kit's springs stand still.
- **Performance:** one WebGL2 context draws every glass surface, and it stops completely when nothing moves. The backdrops are still and filter-free. In headless Chromium (software rendering, 1440×900), the home page went from about 16 fps to about 60 fps, idle and while scrolling, after moving from `liquid-glass-react` (13 SVG filters and animated `blur()` blobs) to this kit.
- **Lighthouse:** the scores below predate the move to Liquid Glass UI; re-measure before quoting them.
- **Lighthouse** (production build, local):

  | | Performance | Accessibility | Best practices | SEO |
  |---|---|---|---|---|
  | Desktop (`/en`, `/ja`, case study) | 100 | 100 | 100 | 100 |
  | Mobile, devtools throttling | 92 | 100 | 100 | 100 |

  Lighthouse's default *simulated* mobile run reports about 80, with LCP around 3 s. Its model, run on localhost, puts all the JS on the LCP path. The measured LCP equals FCP, because the hero text paints on the first frame.
