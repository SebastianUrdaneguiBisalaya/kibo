import { Button } from '@kibo/ui/components/button';
import { SettingsIcon } from 'lucide-react';
import { useTranslate } from '../../shared/hooks/use-translate';

/** Fixed at the bottom right of every screen. */
export const SettingsButton = () => {
	const t = useTranslate();

	return (
		<Button aria-label={t('shell.openSettings')} className='fixed right-6 bottom-6' size='icon' variant='outline'>
			<SettingsIcon />
		</Button>
	);
};
