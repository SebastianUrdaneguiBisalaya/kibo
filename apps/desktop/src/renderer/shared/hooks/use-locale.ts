import { type Locale, resolveLanguage } from '@kibo/i18n';
import { useSettings } from '../stores/settings-store';

/** The locale to show: the chosen language, or the computer's. */
export const useLocale = (): Locale =>
	resolveLanguage(
		useSettings(state => state.settings?.language ?? 'system'),
		navigator.language
	);
