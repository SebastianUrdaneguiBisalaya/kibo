import type { Issue } from '@kibo/core';
import { Button } from '@kibo/ui/components/button';
import { FieldDescription, FieldError } from '@kibo/ui/components/field';
import { UploadIcon } from 'lucide-react';
import { useState } from 'react';
import { useTranslate } from '../../shared/hooks/use-translate';
import { useTranslateIssue } from '../../shared/hooks/use-translate-issue';
import { useSettings } from '../../shared/stores/settings-store';
import { UserAvatar } from './user-avatar';

/** Chooses the profile picture, which is saved right away. */
export const AvatarPicker = () => {
	const chooseAvatar = useSettings(state => state.chooseAvatar);
	const [issue, setIssue] = useState<Issue | null>(null);
	const t = useTranslate();
	const translateIssue = useTranslateIssue();

	return (
		<div className='flex flex-col gap-2'>
			<div className='flex items-center gap-4'>
				<Button aria-label={t('profile.choosePhoto')} className='size-16 rounded-full p-0' onClick={async () => setIssue(await chooseAvatar())} variant='ghost'>
					<UserAvatar className='size-16' fallback={<UploadIcon className='size-5' />} />
				</Button>
				<FieldDescription>{t('profile.photoHint')}</FieldDescription>
			</div>
			{issue !== null && <FieldError>{translateIssue(issue)}</FieldError>}
		</div>
	);
};
