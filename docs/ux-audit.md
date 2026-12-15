# UX / accessibility audit (everything except the chat)

Scope: landing page, glass navigation, blog index and posts, case studies, sign-in / sign-up, 404, footer, theme and language switches.

## Method

- Production build (`npm run build`) served by `scripts/start-standalone.mjs`.
- Playwright screenshots at 390×844 and 1440×900 (deviceScaleFactor 1), light and dark, EN and JA, after scrolling each page once so scroll-triggered reveals have run.
- Automated checks per page and viewport: horizontal overflow at 320 px, heading order and number of `h1`s, interactive elements without a name, tap targets under 44 px on phones, console errors.
- axe-core (WCAG 2 A/AA, 2.1 AA, best practices) on every page, in both themes, with reduced motion.
- Keyboard pass: Tab through the home page, blog index and sign-in form, reading the computed outline of each focused element and taking a screenshot of it.

Severity: **High** blocks or seriously hinders a group of users. **Medium** fails a WCAG AA criterion or degrades a common task. **Low** is polish.

## Findings

| Page | Issue | Severity | Fix / status |
|---|---|---|---|
| All pages with glass controls (nav "Hire me", hero CTAs, blog RSS / contact band, auth submit) | No visible keyboard focus. The kit draws its ring as a `box-shadow`, and the glass layer sets `box-shadow: none !important` on every host once its first frame is drawn, so the ring disappears. | High | **Fixed.** Unlayered `outline` on focused glass hosts in `globals.css` (an outline is not affected by the kit's reset). e2e: "glass call-to-action links show a keyboard focus ring". |
| Sign-in / sign-up | Glass text fields showed no focus indicator at all (same cause; the input itself is `outline-none`). | High | **Fixed.** The host draws the outline while its own input has keyboard focus (`:has(> input:focus-visible)`). e2e: "content sits in landmarks and fields show a focus ring". |
| All pages | Focus ring colour `#2997ff` is 2.8:1 on `#f5f5f7` and 3.0:1 on white (WCAG 1.4.11 needs 3:1). | Medium | **Fixed.** New `--color-focus` token: `#0071e3` in light (4.7:1 on white, 4.3:1 on the dark hero), `#2997ff` in dark (7:1 on black). |
| Blog index, blog post (TOC numbers, reading time on cards) | `text-ink-tertiary` (`#86868b`) is 3.6:1 on white for 12–14 px text (axe `color-contrast`, 10–11 nodes per page). | Medium | **Fixed.** Light-theme tertiary ink is now `#737378` (4.7:1). Dark theme unchanged (5.8:1). e2e checks the computed colour. |
| Blog cards (light and dark) | Tag overflow counter ("+2") at 60 % opacity: 2.4:1 light, 3.4:1 dark. | Medium | **Fixed.** Inherits the list colour without the opacity. |
| Sign-in / sign-up | Top bar and the lens showcase sat outside any landmark (axe `region`, 5 nodes). | Medium | **Fixed.** The top bar is a `<header>` (banner), the showcase an `<aside>` named after its eyebrow. |
| 404 | Tab title was just the site name; only one way out ("Back to home"); no `#main`. | Medium | **Fixed.** Localized title ("Page not found — …" / 「ページが見つかりません — …」) via a hoisted `<title>` (a not-found `metadata` export is not applied here), a "Or try one of these" nav (Projects, Blog, Chat, Contact, 44 px pills) and `id="main"`. e2e: "404 has a real title and links somewhere useful". |
| Home (phones) | Menu toggle is 36 × 36 px. | Medium | **Fixed.** 44 × 44 px. |
| Home (phones) | Mobile menu: Escape closed the sheet but dropped focus to `<body>`; a tap outside did not close it. | Medium | **Fixed.** Escape returns focus to the toggle; a pointer-down outside the sheet and bar closes it. e2e covers both. |
| Footer (phones) | Footer links 15 px tall with 8 px gaps; theme segments 24 px; language link 15 px. | Medium | **Fixed.** Links get 6 px vertical padding on phones (gap removed, so the layout barely moves), theme segments are 32 px, the language link 27 px. e2e: "footer controls are comfortable tap targets on phones". |
| Blog post, case study | "‹ All articles" / "‹ All projects" back links 25 px tall; "Back to top" 21 px. | Low | **Fixed.** 41 px / 40 px. |
| Sign-in / sign-up | "Show" password toggle 20 px tall. | Low | **Fixed.** 32 px, with a negative margin so the field does not move. |
| Sign-in / sign-up | "Back to site" and language link 37 px; language link at 70 % white. | Low | **Fixed.** 44 px, 80 % white. |
| Blog posts, case studies (JA, phones) | At the Latin headline size a long katakana word breaks mid-word (「コールドスター／ト」), and 「取り／組んで」 in the blog CTA. | Medium | **Fixed.** Japanese `.text-headline` is `clamp(1.75rem, 6.4vw, 3.5rem)`; the post title now breaks at phrase boundaries. BudouX splits 「取り｜組んで」 as two phrases at any size, so the CTA reads 「似たような課題をお持ちですか？」 instead. |
| Blog posts | Section `#` anchors were `aria-hidden` and `tabindex=-1`: unreachable by keyboard and invisible on touch screens (no hover). The existing "Link to this section" copy was unused. | Medium | **Fixed.** Focusable, shown on focus, 60 % visible on `hover: none` devices, labelled from the dictionary via the locale root param. e2e: "section anchors are keyboard reachable and localized". |
| Case study | Hero eyebrow said "Selected projects" (the home section title) above a single project. | Low | **Fixed.** "Case study" / 「ケーススタディ」. |
| Case study | "Next project" label over the cover's white rings (low contrast in places). | Low | **Fixed.** Bottom-up scrim and 85 % white label. |
| All pages | Horizontal overflow at 320 px wide. | — | **OK.** None found (EN/JA, light/dark, all pages). e2e guards `/en`, `/ja`, a case study and the 404. |
| All pages | Heading order, one `h1` per page, unnamed links/buttons. | — | **OK.** No skips, exactly one `h1`, no unnamed controls. |
| All pages | Console errors. | — | **OK.** Only the 404 document's own status and WebGL driver performance warnings (headless software GL). |
| All pages | Reduced motion. | — | **OK.** CSS animations are cut to 0.01 ms, Motion uses `reducedMotion="user"`, the scroll story lays out statically, the auth lens stops following the pointer, back-to-top / topic jumps scroll instantly. |
| Blog post, archive | Date and reading-time localization. | — | **OK.** `Intl.DateTimeFormat` with the locale tag (「2026年10月8日」, "Oct 8"), 「約6分で読めます」. |
| Footer (JA) | "Copyright © … All rights reserved." stays English in Japanese. | Low | **Fixed.** 「© {year} {name}　無断転載・複製を禁じます。」 in Japanese; Privacy and Terms links next to it. |
| Sign-up | "I agree to the terms and privacy policy" has no link to either document. | Low | **Fixed.** New `/[lang]/privacy` and `/[lang]/terms` pages (EN/JA, in the sitemap); both words link there and open in a new tab, so the form keeps its input. |
| Sign-in / sign-up | `aria-pressed` plus a changing `aria-label` on the show-password toggle (state announced twice). | Low | **Fixed.** One toggle-button pattern: a fixed name ("Show password") and `aria-pressed`. |
| Home | Hero lede and greeting run over the decorative striped disc and rings; contrast varies with the mesh. | Low | **Fixed.** A soft dark text shadow under the greeting and lede. |
| Sign-in (phones) | Inactive glass tab label is dim over the dark card. | Low | **Fixed.** Overridden from `AuthShell` (the shell is always dark): neutral-200, white on hover. The kit is untouched. |

## Verification

- `npm run lint`, `npm run typecheck`, `npm run build`: pass.
- axe-core after the fixes: no violations on `/en`, `/en/blog`, a blog post, a case study, `/en/sign-in`, `/en/sign-up`, the 404, `/ja`, `/ja/sign-in` (light and dark).
- `E2E_PORT=3203 CI=1 npx playwright test e2e/landing.spec.ts e2e/blog.spec.ts e2e/auth.spec.ts`: 73 passed, 3 skipped (mobile-only tests on the desktop project).
