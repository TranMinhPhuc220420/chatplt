/** Supported locales. Adding one: extend this list and add a dictionary. */
export const locales = ["en", "ja"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

/** Native names, shown in the language switcher. */
export const localeNames: Record<Locale, string> = {
  en: "English",
  ja: "日本語",
};

/** BCP 47 tags for <html lang> and OpenGraph. */
export const localeTags: Record<Locale, string> = {
  en: "en-US",
  ja: "ja-JP",
};

export function hasLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}
