import { THUMBNAIL_BATCH } from '@kibo/files/contract';
import { create } from 'zustand';

type ThumbnailsState = {
	/** Data URLs by `thumbnailKey`. */
	previews: Record<string, string>;
	/** Asks for the picture of a page; pages asked for together are drawn together. */
	request: (path: string, page: number) => void;
};

export const thumbnailKey = (path: string, page: number): string => `${page}:${path}`;

const waiting = new Map<string, Set<number>>();
let drawing = false;

/** Page pictures, drawn only for the pages that are looked at. */
export const useThumbnails = create<ThumbnailsState>()((set, get) => {
	// One request at a time: each one runs in its own process.
	const drain = async () => {
		if (drawing) return;
		drawing = true;
		for (let next = waiting.entries().next(); !next.done; next = waiting.entries().next()) {
			const [path, pages] = next.value;
			const batch = [...pages].slice(0, THUMBNAIL_BATCH);
			for (const page of batch) pages.delete(page);
			if (pages.size === 0) waiting.delete(path);
			const result = await window.desktop.files.thumbnails({ pages: batch, path });
			if (result.ok) set(state => ({ previews: { ...state.previews, ...Object.fromEntries(result.value.thumbnails.map(({ dataUrl, page }) => [thumbnailKey(path, page), dataUrl])) } }));
		}
		drawing = false;
	};

	return {
		previews: {},
		request: (path, page) => {
			if (get().previews[thumbnailKey(path, page)] !== undefined) return;
			waiting.set(path, (waiting.get(path) ?? new Set()).add(page));
			// Lets every page that just came into view join the same batch.
			setTimeout(() => void drain(), 50);
		},
	};
});
