import type { Settings } from '@kibo/settings';
import { create } from 'zustand';

type SettingsState = {
	/** The profile picture as a data URL; null when there is none. */
	avatar: string | null;
	/** Null until they arrive from the main process. */
	settings: Settings | null;
	load: () => Promise<void>;
};

/** The user's settings, shared by every screen. */
export const useSettings = create<SettingsState>()(set => ({
	avatar: null,
	load: async () => {
		const [settings, avatar] = await Promise.all([window.desktop.settings.get(), window.desktop.settings.getAvatar()]);
		if (settings.ok) set({ settings: settings.value });
		if (avatar.ok) set({ avatar: avatar.value.dataUrl });
	},
	settings: null,
}));
