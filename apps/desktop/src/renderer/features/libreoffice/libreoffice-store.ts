import type { ComponentProgress, ComponentStatus } from '@kibo/components/contract';
import type { Issue } from '@kibo/core';
import { create } from 'zustand';

type LibreOfficeState = {
	cancel: () => Promise<void>;
	/** Downloads and installs it. Only call it when the user asks: it is hundreds of MB. */
	install: () => Promise<void>;
	/** Why the last install failed, or null. */
	issue: Issue | null;
	load: () => Promise<void>;
	/** Null while nothing is being downloaded. */
	progress: ComponentProgress | null;
	/** Deletes the one Kibo downloaded. */
	remove: () => Promise<void>;
	status: ComponentStatus | null;
};

/** The optional LibreOffice component, shared by whatever offers it. */
export const useLibreOffice = create<LibreOfficeState>()((set, get) => ({
	cancel: async () => {
		await window.desktop.components.cancel('libreoffice');
	},
	install: async () => {
		set(state => ({ issue: null, status: state.status === null ? null : { ...state.status, state: 'installing' } }));
		const stop = window.desktop.components.onProgress(progress => set({ progress }));
		const result = await window.desktop.components.install('libreoffice');
		stop();
		// A cancel was asked for, so it is not an error to show.
		const issue = result.ok ? null : (result.error.issues[0] ?? null);
		set({ issue: issue?.key === 'components.cancelled' ? null : issue, progress: null });
		await get().load();
	},
	issue: null,
	load: async () => {
		const result = await window.desktop.components.status('libreoffice');
		if (result.ok) set({ status: result.value });
	},
	progress: null,
	remove: async () => {
		const result = await window.desktop.components.remove('libreoffice');
		set(result.ok ? { issue: null, status: result.value } : { issue: result.error.issues[0] ?? null });
	},
	status: null,
}));
