/** The language every article is first written in. */
export const HELP_ORIGINAL_LOCALE = "en";

/** Languages an article can also be written in. `name` is what readers of that language call it. */
export const HELP_TRANSLATION_LOCALES = [
  { code: "fr", name: "Français", english: "French" },
  { code: "de", name: "Deutsch", english: "German" },
  { code: "es", name: "Español", english: "Spanish" },
  { code: "pt", name: "Português", english: "Portuguese" },
  { code: "it", name: "Italiano", english: "Italian" },
  { code: "nl", name: "Nederlands", english: "Dutch" },
  { code: "pl", name: "Polski", english: "Polish" },
  { code: "sv", name: "Svenska", english: "Swedish" },
  { code: "tr", name: "Türkçe", english: "Turkish" },
  { code: "ru", name: "Русский", english: "Russian" },
  { code: "uk", name: "Українська", english: "Ukrainian" },
  { code: "ar", name: "العربية", english: "Arabic", rtl: true },
  { code: "he", name: "עברית", english: "Hebrew", rtl: true },
  { code: "hi", name: "हिन्दी", english: "Hindi" },
  { code: "ja", name: "日本語", english: "Japanese" },
  { code: "ko", name: "한국어", english: "Korean" },
  { code: "zh", name: "中文", english: "Chinese" },
  { code: "id", name: "Bahasa Indonesia", english: "Indonesian" },
  { code: "vi", name: "Tiếng Việt", english: "Vietnamese" },
] as const;

export type HelpTranslationLocale = (typeof HELP_TRANSLATION_LOCALES)[number]["code"];
export type HelpLocale = typeof HELP_ORIGINAL_LOCALE | HelpTranslationLocale;

export const HELP_TRANSLATION_LOCALE_CODES = HELP_TRANSLATION_LOCALES.map((l) => l.code) as [
  HelpTranslationLocale,
  ...HelpTranslationLocale[],
];

type LocaleInfo = { code: string; name: string; english: string; rtl?: boolean };

export function helpLocale(code: string): LocaleInfo {
  if (code === HELP_ORIGINAL_LOCALE) return { code, name: "English", english: "English" };
  return HELP_TRANSLATION_LOCALES.find((l) => l.code === code) ?? { code, name: code, english: code };
}

export function isHelpTranslationLocale(code: string): code is HelpTranslationLocale {
  return HELP_TRANSLATION_LOCALES.some((l) => l.code === code);
}

/** Display order: the original, then the list's order. */
export function sortByLocale<T extends { locale: string }>(items: T[]): T[] {
  const order = new Map<string, number>(HELP_TRANSLATION_LOCALES.map((l, i) => [l.code, i + 1]));
  return [...items].sort((a, b) => (order.get(a.locale) ?? 0) - (order.get(b.locale) ?? 0));
}
