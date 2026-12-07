import { DEFAULT_LOCALE, type Locale } from './index';

const en = {
	'notifications.taskDone': 'Your files are ready.',
	'notifications.taskFailed': 'Something went wrong. Open Kibo to see what happened.',
	'notifications.taskNoOutput': 'Nothing was saved. Open Kibo to see why.',
} as const;

export type MessageKey = keyof typeof en;

const es: Record<MessageKey, string> = {
	'notifications.taskDone': 'Tus archivos están listos.',
	'notifications.taskFailed': 'Algo salió mal. Abre Kibo para ver qué pasó.',
	'notifications.taskNoOutput': 'No se guardó nada. Abre Kibo para ver por qué.',
};

const messages: Record<Locale, Record<MessageKey, string>> = { en, es };

/** The text for `key` in `locale`. Only the UI layer (renderer, notifications) translates; backend packages return keys. */
export const translate = (locale: Locale, key: MessageKey): string => messages[locale][key] ?? messages[DEFAULT_LOCALE][key];
