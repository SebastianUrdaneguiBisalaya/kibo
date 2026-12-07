import type { Issue } from '@kibo/core';
import type { FileInfo } from '@kibo/files/contract';
import { create } from 'zustand';

export type PickedFile = FileInfo & {
	/** Null until it is drawn, and for files that have none. */
	preview: string | null;
};

type FilesState = {
	/** Describes allowed paths and adds the ones not already in the list. Resolves with how many it added. */
	add: (paths: string[]) => Promise<number>;
	clear: () => void;
	files: PickedFile[];
	/** Why the last files could not be added, or null. */
	issue: Issue | null;
	remove: (path: string) => void;
	report: (issue: Issue | null) => void;
};

const HAS_PREVIEW = /\.(png|jpe?g|webp|avif|gif|svg|pdf)$/i;

/** The files the user chose to work with. */
export const useFiles = create<FilesState>()((set, get) => ({
	add: async paths => {
		const added = paths.filter(path => !get().files.some(file => file.path === path));
		if (added.length === 0) return 0;
		const info = await window.desktop.files.info(added);
		if (!info.ok) {
			set({ issue: info.error.issues[0] ?? null });
			return 0;
		}
		set(state => ({ files: [...state.files, ...info.value.files.filter(file => !state.files.some(known => known.path === file.path)).map(file => ({ ...file, preview: null }))] }));
		// One at a time: each preview is drawn in its own process.
		for (const path of added.filter(path => HAS_PREVIEW.test(path))) {
			if (!get().files.some(file => file.path === path)) continue;
			const result = await window.desktop.files.thumbnails({ pages: [1], path });
			const preview = result.ok ? (result.value.thumbnails[0]?.dataUrl ?? null) : null;
			set(state => ({ files: state.files.map(file => (file.path === path ? { ...file, preview } : file)) }));
		}
		return added.length;
	},
	clear: () => set({ files: [], issue: null }),
	files: [],
	issue: null,
	remove: path => set(state => ({ files: state.files.filter(file => file.path !== path), issue: null })),
	report: issue => set({ issue }),
}));
