import { DEFAULT_LOCALE, type MessageKey, translate } from '@kibo/i18n';
import { useSettings } from '../stores/settings-store';

/** Translates in the user's language. */
export const useTranslate = () => {
	const locale = useSettings(state => state.settings?.language ?? DEFAULT_LOCALE);
	return (key: MessageKey, params?: Record<string, string | number>) => translate(locale, key, params);
};
