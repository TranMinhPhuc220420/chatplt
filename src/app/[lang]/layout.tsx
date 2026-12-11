import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { notFound } from "next/navigation";
import { lang as rootLang } from "next/root-params";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { site } from "@/content/site";
import { hasLocale, locales } from "@/i18n/config";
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

// Static on purpose: Cache Components treats any layout `generateMetadata` as
// runtime data on fallback shells such as /[lang]/chat/[id], even with
// "use cache" + root params, and fails the prerender. Locale-specific metadata
// lives in the pages instead (see `homeMetadata`).
export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.name, template: `%s — ${site.name}` },
  authors: [{ name: site.name }],
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#000000",
};

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const lang = await rootLang();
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
