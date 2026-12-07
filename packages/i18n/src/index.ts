export const LOCALES = ['en', 'es'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

export const isLocale = (value: string): value is Locale => LOCALES.some(locale => locale === value);

/** Picks the supported locale for a BCP 47 tag such as `es-PE`; falls back to the default. */
export const resolveLocale = (tag: string): Locale => {
	const language = tag.toLowerCase().split('-')[0] ?? '';
	return isLocale(language) ? language : DEFAULT_LOCALE;
};

export { type MessageKey, translate, translateIssue } from './messages';
