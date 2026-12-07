export const LOCALES = ['en', 'es'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

export const isLocale = (value: string): value is Locale => LOCALES.some(locale => locale === value);

/** Picks the supported locale for a BCP 47 tag such as `es-PE`; falls back to the default. */
export const resolveLocale = (tag: string): Locale => {
	const language = tag.toLowerCase().split('-')[0] ?? '';
	return isLocale(language) ? language : DEFAULT_LOCALE;
};

/** What the user can choose: a locale, or `system` to follow the computer's language. */
export const LANGUAGES = ['system', ...LOCALES] as const;
export type Language = (typeof LANGUAGES)[number];

/** The locale to show: the chosen one, or for `system` the one that matches `systemTag`. */
export const resolveLanguage = (language: Language, systemTag: string): Locale => (language === 'system' ? resolveLocale(systemTag) : language);

export { type MessageKey, translate, translateIssue } from './messages';
