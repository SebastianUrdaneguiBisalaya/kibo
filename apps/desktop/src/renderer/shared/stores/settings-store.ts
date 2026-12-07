import type { Issue, Result } from '@kibo/core';
import type { Settings, SettingsPatch } from '@kibo/settings';
import { create } from 'zustand';

type SettingsState = {
	/** The profile picture as a data URL; null when there is none. */
	avatar: string | null;
	/** Opens the native dialog and saves the chosen picture. Returns what went wrong, or null. */
	chooseAvatar: () => Promise<Issue | null>;
	load: () => Promise<void>;
	/** Why the settings could not be loaded, or null. */
	loadIssue: Issue | null;
	/** Saves some settings. Returns what went wrong, or null. */
	save: (patch: SettingsPatch) => Promise<Issue | null>;
	/** Null until they arrive from the main process. */
	settings: Settings | null;
};

/** The first issue of a failed call, or null. */
const issueOf = <T>(result: Result<T>): Issue | null => (result.ok ? null : (result.error.issues[0] ?? null));

/** The user's settings, shared by every screen. */
export const useSettings = create<SettingsState>()((set, get) => ({
	avatar: null,
	chooseAvatar: async () => {
		const picked = await window.desktop.files.pickFiles({ extensions: ['png', 'jpg', 'jpeg', 'webp'], multiple: false });
		if (!picked.ok) return issueOf(picked);
		const [path] = picked.value.paths;
		if (path === undefined) return null;
		const result = await window.desktop.settings.setAvatar(path);
		if (result.ok) await get().load();
		return issueOf(result);
	},
	load: async () => {
		const [settings, avatar] = await Promise.all([window.desktop.settings.get(), window.desktop.settings.getAvatar()]);
		set(settings.ok ? { loadIssue: null, settings: settings.value } : { loadIssue: issueOf(settings) });
		if (avatar.ok) set({ avatar: avatar.value.dataUrl });
	},
	loadIssue: null,
	save: async patch => {
		const result = await window.desktop.settings.update(patch);
		if (result.ok) set({ settings: result.value });
		return issueOf(result);
	},
	settings: null,
}));
