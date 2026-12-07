import type { Issue } from '@kibo/core';
import { useEffect, useState } from 'react';
import { useSettings } from '../../shared/stores/settings-store';

/** Copying the picture reports no progress, so the bar animates for this long at least. */
const MINIMUM_MS = 700;
const DONE_VISIBLE_MS = 3000;

export type AvatarUpload = {
	bytes: number;
	issue: Issue | null;
	name: string;
	preview: string | null;
	progress: number;
	state: 'uploading' | 'done' | 'error';
};

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

/** Picks a profile picture and saves it, keeping what the toast shows. `upload` is null when there is nothing to show. */
export const useAvatarUpload = () => {
	const setAvatar = useSettings(state => state.setAvatar);
	const [upload, setUpload] = useState<AvatarUpload | null>(null);

	useEffect(() => {
		if (upload?.state !== 'done') return;
		const timer = setTimeout(() => setUpload(null), DONE_VISIBLE_MS);
		return () => clearTimeout(timer);
	}, [upload?.state]);

	const choose = async (): Promise<void> => {
		const picked = await window.desktop.files.pickFiles({ extensions: ['png', 'jpg', 'jpeg', 'webp'], multiple: false });
		const path = picked.ok ? picked.value.paths[0] : undefined;
		if (path === undefined) return;

		const [info, thumbnails] = await Promise.all([window.desktop.files.info([path]), window.desktop.files.thumbnails({ pages: [1], path })]);
		const file = info.ok ? info.value.files[0] : undefined;
		const started: AvatarUpload = {
			bytes: file?.bytes ?? 0,
			issue: null,
			name: file?.name ?? '',
			preview: thumbnails.ok ? (thumbnails.value.thumbnails[0]?.dataUrl ?? null) : null,
			progress: 0,
			state: 'uploading',
		};
		setUpload(started);
		// The bar needs one painted frame at 0 to animate from.
		await wait(50);
		setUpload({ ...started, progress: 90 });
		const [issue] = await Promise.all([setAvatar(path), wait(MINIMUM_MS)]);
		setUpload({ ...started, issue, progress: 100, state: issue === null ? 'done' : 'error' });
	};

	return { choose, dismiss: () => setUpload(null), upload };
};
