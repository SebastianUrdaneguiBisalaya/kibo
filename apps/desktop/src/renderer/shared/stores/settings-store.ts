import type { Issue, Result } from '@kibo/core';
import type { Settings, SettingsPatch } from '@kibo/settings';
import { create } from 'zustand';

type SettingsState = {
	/** The profile picture as a data URL; null when there is none. */
	avatar: string | null;
	load: () => Promise<void>;
	/** Why the settings could not be loaded, or null. */
	loadIssue: Issue | null;
	removeAvatar: () => Promise<void>;
	/** Saves some settings. Returns what went wrong, or null. */
	save: (patch: SettingsPatch) => Promise<Issue | null>;
	/** Saves a picked picture as the profile one. Returns what went wrong, or null. */
	setAvatar: (path: string) => Promise<Issue | null>;
	/** Null until they arrive from the main process. */
	settings: Settings | null;
};

/** The first issue of a failed call, or null. */
const issueOf = <T>(result: Result<T>): Issue | null => (result.ok ? null : (result.error.issues[0] ?? null));

/** The user's settings, shared by every screen. */
export const useSettings = create<SettingsState>()((set, get) => ({
	avatar: null,
	load: async () => {
		const [settings, avatar] = await Promise.all([window.desktop.settings.get(), window.desktop.settings.getAvatar()]);
		set(settings.ok ? { loadIssue: null, settings: settings.value } : { loadIssue: issueOf(settings) });
		if (avatar.ok) set({ avatar: avatar.value.dataUrl });
	},
	loadIssue: null,
	removeAvatar: async () => {
		const result = await window.desktop.settings.removeAvatar();
		if (result.ok) await get().load();
	},
	save: async patch => {
		const result = await window.desktop.settings.update(patch);
		if (result.ok) set({ settings: result.value });
		return issueOf(result);
	},
	setAvatar: async path => {
		const result = await window.desktop.settings.setAvatar(path);
		if (result.ok) await get().load();
		return issueOf(result);
	},
	settings: null,
}));
