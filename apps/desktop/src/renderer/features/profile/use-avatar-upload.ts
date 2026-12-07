import { toast } from '@kibo/ui/components/toast';
import { useState } from 'react';
import { formatBytes } from '../../shared/format/format-bytes';
import { useLocale } from '../../shared/hooks/use-locale';
import { useTranslate } from '../../shared/hooks/use-translate';
import { useTranslateIssue } from '../../shared/hooks/use-translate-issue';
import { useSettings } from '../../shared/stores/settings-store';

const DONE_VISIBLE_MS = 3000;

/** Picks a profile picture and saves it, telling how it goes in a toast. */
export const useAvatarUpload = () => {
	const setAvatar = useSettings(state => state.setAvatar);
	const [uploading, setUploading] = useState(false);
	const locale = useLocale();
	const t = useTranslate();
	const translateIssue = useTranslateIssue();

	const choose = async (): Promise<void> => {
		const picked = await window.desktop.files.pickFiles({ extensions: ['png', 'jpg', 'jpeg', 'webp'], multiple: false });
		const path = picked.ok ? picked.value.paths[0] : undefined;
		if (path === undefined) return;

		setUploading(true);
		const info = await window.desktop.files.info([path]);
		const file = info.ok ? info.value.files[0] : undefined;
		const size = formatBytes(file?.bytes ?? 0, locale);
		const id = toast.add({ description: size, title: file?.name ?? '', type: 'loading' });
		const issue = await setAvatar(path);
		setUploading(false);
		if (issue === null) toast.update(id, { description: `${size} · ${t('profile.photoSaved')}`, timeout: DONE_VISIBLE_MS, type: 'success' });
		else toast.update(id, { description: translateIssue(issue), timeout: 0, type: 'error' });
	};

	return { choose, uploading };
};
