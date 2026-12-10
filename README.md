# Liquid Glass Landing

A personal landing page with an Apple-inspired UI and a Liquid Glass effect.

**Stack:** Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind CSS 4 · [liquid-glass-react](https://github.com/rdev/liquid-glass-react) 1.1 · [Motion](https://motion.dev) 15

## Run it

You need Node.js 20.9 or later (tested on 22).

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm start        # serve the production build
npm run lint
```

To test the CSS fallback in Chrome (the surface Safari and Firefox get), open `http://localhost:3000/?glass=off`.

## Make it yours

All personal details and copy live in **`src/content/site.ts`**: name, handle, email, social links, nav links, features and projects. The projects and their numbers are placeholders, so replace them before publishing.

Set the public URL at deploy time. It is used for metadata, the OG image, `robots.txt` and `sitemap.xml`:

```bash
NEXT_PUBLIC_SITE_URL=https://yourname.dev
```

## Sections

| Section | Background | Notes |
|---|---|---|
| Nav | floating | Liquid glass capsule. Switches to dark text over light sections (`data-nav-theme`). Below `md` it has a CSS-glass dropdown menu (Escape closes it). |
| Hero | gradient mesh | Entrance runs in CSS so text paints on the first frame (good LCP). |
| Features | black + mesh | 6 glass cards. |
| Projects | white | Case study tiles with a glass info panel over cover art. |
| ScrollStory | `#f5f5f7` | 400vh sticky scrub with a refracting lens. Static layout under reduced motion. |
| Footer | `#f5f5f7` | Contact CTA and link columns. |

## Project layout

```
src/
├── app/
│   ├── globals.css            # Design tokens (@theme), glass fallback, keyframes, reduced motion
│   ├── layout.tsx             # Metadata, Inter (next/font) fallback font, MotionConfig provider
│   ├── page.tsx               # Page composition + skip link
│   ├── opengraph-image.tsx    # Generated 1200×630 social preview
│   ├── icon.svg               # Favicon
│   ├── robots.ts / sitemap.ts
├── content/
│   └── site.ts                # Personal details and all copy
├── components/
│   ├── glass/
│   │   ├── GlassSurface.tsx   # Core: layout-safe, SSR-safe wrapper around <LiquidGlass>
│   │   ├── GlassNav.tsx       # Floating capsule nav, switches theme per section
│   │   ├── GlassButton.tsx    # CTA (a real <a> inside the glass)
│   │   └── GlassCard.tsx      # Feature card
│   ├── sections/
│   │   ├── Hero.tsx           # Headline, subheadline, 2 CTAs, gradient mesh backdrop
│   │   ├── Features.tsx       # Grid of glass cards
│   │   ├── Projects.tsx       # Case study tiles
│   │   ├── ScrollStory.tsx    # Sticky, scroll-scrubbed story (Motion useScroll)
│   │   └── Footer.tsx         # apple.com-style footer + contact CTA
│   ├── motion/
│   │   ├── Reveal.tsx         # Spring reveal on scroll into view
│   │   └── MotionProvider.tsx # <MotionConfig reducedMotion="user">
│   └── visuals/
│       └── MeshBackdrop.tsx   # CSS gradient mesh + crisp shapes behind the glass
├── hooks/
│   ├── useLiquidGlassSupport.ts   # Chromium detection (hydration-safe)
│   ├── useMediaQuery.ts           # Live media query (hydration-safe)
│   └── usePrefersReducedMotion.ts
└── lib/
    ├── cn.ts
    └── motion.ts              # Shared springs and the Apple easing curve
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
  | Desktop | 98–99 | 100 | 100 | 100 |
  | Mobile, devtools throttling | 92 | 100 | 100 | 100 |

  Lighthouse's default *simulated* mobile run reports about 80, with LCP around 3 s. Its model, run on localhost, puts all the JS on the LCP path. The measured LCP equals FCP, because the hero text paints on the first frame.
