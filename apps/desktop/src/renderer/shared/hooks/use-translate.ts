import { type MessageKey, translate } from '@kibo/i18n';
import { useLocale } from './use-locale';

/** Translates in the user's language. */
export const useTranslate = () => {
	const locale = useLocale();
	return (key: MessageKey, params?: Record<string, string | number>) => translate(locale, key, params);
};
