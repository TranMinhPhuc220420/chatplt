import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { notFound } from "next/navigation";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { site } from "@/content/site";
import { hasLocale, localeTags, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { themeBootScript } from "@/lib/theme";
import "../globals.css";

// Fallback for non-Apple platforms; Apple devices use SF Pro via -apple-system.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  const title = `${site.name} — ${dict.meta.role}`;

  return {
    metadataBase: new URL(site.url),
    title: { default: title, template: `%s — ${site.name}` },
    description: dict.meta.description,
    authors: [{ name: site.name }],
    alternates: {
      canonical: `/${lang}`,
      languages: Object.fromEntries(locales.map((l) => [localeTags[l], `/${l}`])),
    },
    openGraph: {
      type: "website",
      url: `/${lang}`,
      siteName: site.name,
      locale: localeTags[lang].replace("-", "_"),
      title,
      description: dict.meta.description,
    },
    twitter: { card: "summary_large_image", title, description: dict.meta.description },
  };
}

export const viewport: Viewport = {
  themeColor: "#000000",
};

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();

  return (
    // data-theme is set by the boot script before hydration.
    <html lang={lang} className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body>
        <MotionProvider>{children}</MotionProvider>
        {/* Vercel Web Analytics only exists on Vercel; elsewhere its script would 404. */}
        {process.env.VERCEL && <Analytics />}
      </body>
    </html>
  );
}
