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

## Project layout

```
src/
├── app/
│   ├── globals.css            # Design tokens (@theme), glass fallback, keyframes, reduced motion
│   ├── layout.tsx             # Inter (next/font) fallback font, MotionConfig provider
│   └── page.tsx               # Page composition
├── components/
│   ├── glass/
│   │   ├── GlassSurface.tsx   # Core: layout-safe, SSR-safe wrapper around <LiquidGlass>
│   │   ├── GlassNav.tsx       # Floating capsule nav, switches theme per section
│   │   ├── GlassButton.tsx    # CTA (a real <a> inside the glass)
│   │   └── GlassCard.tsx      # Feature card
│   ├── sections/
│   │   ├── Hero.tsx           # Headline, subheadline, 2 CTAs, gradient mesh backdrop
│   │   ├── Features.tsx       # Grid of glass cards
│   │   ├── ScrollStory.tsx    # Sticky, scroll-scrubbed story (Motion useScroll)
│   │   └── Footer.tsx         # apple.com-style footer + contact CTA
│   ├── motion/
│   │   ├── Reveal.tsx         # Spring reveal on scroll into view
│   │   └── MotionProvider.tsx # <MotionConfig reducedMotion="user">
│   └── visuals/
│       └── MeshBackdrop.tsx   # CSS gradient mesh + crisp shapes behind the glass
├── hooks/
│   ├── useLiquidGlassSupport.ts   # Chromium detection (hydration-safe)
│   └── usePrefersReducedMotion.ts # Live media query (hydration-safe)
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
  - Wrappers that animate `transform` back to `none` need `will-change-transform`. Without it, Chromium renders the glass unclipped for that frame.
- **Reduced motion:** `MotionConfig reducedMotion="user"` is set globally. CSS animations are switched off. `ScrollStory` falls back to a static stacked layout, and glass elasticity is set to 0.
- **Performance:** each glass surface is an SVG filter combined with a backdrop filter. The page has about 10. Keep the count low on mobile.
