import { ImageResponse } from "next/og";
import { site } from "@/content/site";
import { defaultLocale, hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

export const alt = site.name;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * The built-in OG font has no Japanese glyphs. Fetch Noto Sans JP from Google
 * Fonts, subset to just the characters we draw (a few KB). Returns null on
 * any failure so the image falls back to English instead of failing the build.
 */
async function loadJapaneseFont(text: string): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch(
      `https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@700&text=${encodeURIComponent(text)}`,
    ).then((res) => (res.ok ? res.text() : ""));
    const url = /src: url\((.+?)\) format\('(?:opentype|truetype)'\)/.exec(css)?.[1];
    if (!url) return null;
    const res = await fetch(url);
    return res.ok ? await res.arrayBuffer() : null;
  } catch {
    return null;
  }
}

/** Social preview: the hero's gradient mesh with a glass-like panel. */
export default async function OpengraphImage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: requested } = await params;
  const lang = hasLocale(requested) ? requested : defaultLocale;
  let dict = await getDictionary(lang);

  const headline = dict.hero.headline;
  let fonts: { name: string; data: ArrayBuffer; weight: 700 }[] | undefined;
  if (lang === "ja") {
    const data = await loadJapaneseFont(`${site.name}${headline.join("")}`);
    if (data) fonts = [{ name: "Noto Sans JP", data, weight: 700 }];
    else dict = await getDictionary("en");
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          // Satori crashes on `undefined` style values, so only set the key when needed.
          ...(fonts ? { fontFamily: "Noto Sans JP" } : {}),
          background:
            "radial-gradient(circle at 15% 20%, #5b5bff 0%, transparent 45%), radial-gradient(circle at 85% 85%, #ff3d7f 0%, transparent 45%), radial-gradient(circle at 60% 40%, #ffb800 0%, transparent 35%), #07070c",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            padding: "56px 80px",
            borderRadius: 48,
            background: "rgba(255,255,255,0.12)",
            border: "1.5px solid rgba(255,255,255,0.35)",
            color: "white",
          }}
        >
          <div style={{ fontSize: 32, opacity: 0.8 }}>{site.name}</div>
          {dict.hero.headline.map((line, i) => (
            <div
              key={line}
              style={{ fontSize: 76, fontWeight: 700, letterSpacing: fonts ? 0 : -2, marginTop: i === 0 ? 12 : 0 }}
            >
              {line}
            </div>
          ))}
        </div>
      </div>
    ),
    fonts ? { ...size, fonts } : size,
  );
}
