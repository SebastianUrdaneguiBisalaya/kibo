import { Button } from '@kibo/ui/components/button';
import { FieldDescription } from '@kibo/ui/components/field';
import { UploadIcon } from 'lucide-react';
import { useTranslate } from '../../shared/hooks/use-translate';
import { useSettings } from '../../shared/stores/settings-store';
import { useAvatarUpload } from './use-avatar-upload';
import { UserAvatar } from './user-avatar';

/** Chooses the profile picture, which is saved right away; `removable` can also take it off. */
export const AvatarPicker = ({ removable = false }: { removable?: boolean }) => {
	const hasAvatar = useSettings(state => state.avatar !== null);
	const removeAvatar = useSettings(state => state.removeAvatar);
	const { choose, uploading } = useAvatarUpload();
	const t = useTranslate();

	return (
		<div className='flex items-center gap-4'>
			<Button aria-label={t('profile.choosePhoto')} className='size-16 rounded-full p-0' disabled={uploading} onClick={choose} variant='ghost'>
				<UserAvatar className='size-16' fallback={<UploadIcon className='size-5' />} />
			</Button>
			<FieldDescription>{t('profile.photoHint')}</FieldDescription>
			{removable && hasAvatar && (
				<Button onClick={() => void removeAvatar()} variant='link'>
					{t('profile.removePhoto')}
				</Button>
			)}
		</div>
	);
};
