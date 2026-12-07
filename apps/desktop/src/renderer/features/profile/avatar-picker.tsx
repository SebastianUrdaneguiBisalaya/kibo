import { Button } from '@kibo/ui/components/button';
import { FieldDescription } from '@kibo/ui/components/field';
import { UploadIcon } from 'lucide-react';
import { FileToast } from '../../shared/components/file-toast';
import { formatBytes } from '../../shared/format/format-bytes';
import { useLocale } from '../../shared/hooks/use-locale';
import { useTranslate } from '../../shared/hooks/use-translate';
import { useTranslateIssue } from '../../shared/hooks/use-translate-issue';
import { useSettings } from '../../shared/stores/settings-store';
import { useAvatarUpload } from './use-avatar-upload';
import { UserAvatar } from './user-avatar';

/** Chooses the profile picture, which is saved right away and followed in a toast; `removable` can also take it off. */
export const AvatarPicker = ({ removable = false }: { removable?: boolean }) => {
	const hasAvatar = useSettings(state => state.avatar !== null);
	const removeAvatar = useSettings(state => state.removeAvatar);
	const { choose, dismiss, upload } = useAvatarUpload();
	const locale = useLocale();
	const t = useTranslate();
	const translateIssue = useTranslateIssue();

	const describe = () => {
		if (upload === null) return '';
		if (upload.issue !== null) return translateIssue(upload.issue);
		const size = formatBytes(upload.bytes, locale);
		return upload.state === 'done' ? `${size} · ${t('profile.photoSaved')}` : size;
	};

	return (
		<div className='flex items-center gap-4'>
			<Button aria-label={t('profile.choosePhoto')} className='size-16 rounded-full p-0' disabled={upload?.state === 'uploading'} onClick={choose} variant='ghost'>
				<UserAvatar className='size-16' fallback={<UploadIcon className='size-5' />} />
			</Button>
			<FieldDescription>{t('profile.photoHint')}</FieldDescription>
			{removable && hasAvatar && (
				<Button onClick={() => void removeAvatar()} variant='link'>
					{t('profile.removePhoto')}
				</Button>
			)}
			{upload !== null && (
				<FileToast closeLabel={t('shared.close')} description={describe()} name={upload.name} onClose={dismiss} preview={upload.preview} progress={upload.progress} state={upload.state} />
			)}
		</div>
	);
};
