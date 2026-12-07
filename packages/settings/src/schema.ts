import { LANGUAGES } from '@kibo/i18n';
import { z } from 'zod';

export const THEMES = ['light', 'dark', 'system'] as const;

export const settingsSchema = z.object({
	/** File name of the profile picture inside the settings folder; null when there is none. */
	avatar: z.string().nullable(),
	language: z.enum(LANGUAGES),
	/** The name the user chose; empty until the onboarding. */
	name: z.string().trim().max(80),
	theme: z.enum(THEMES),
});
export type Settings = z.output<typeof settingsSchema>;

/** The settings a user can change directly; the profile picture has its own functions. */
export const settingsPatchSchema = settingsSchema.omit({ avatar: true }).partial();
export type SettingsPatch = z.output<typeof settingsPatchSchema>;

export const defaultSettings = (): Settings => ({ avatar: null, language: 'system', name: '', theme: 'system' });
