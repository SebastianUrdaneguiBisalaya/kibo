import { LANGUAGES } from '@kibo/i18n';
import { THEMES } from '@kibo/settings/contract';
import { Button } from '@kibo/ui/components/button';
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '@kibo/ui/components/dialog';
import { SettingsIcon, XIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslate } from '../../shared/hooks/use-translate';
import { useSettings } from '../../shared/stores/settings-store';
import { LibreOfficeCard } from '../libreoffice/libreoffice-card';
import { AvatarPicker } from '../profile/avatar-picker';
import { NameForm } from '../profile/name-form';
import { ChoiceField } from './choice-field';
import { UpdatesSection } from './updates-section';

const Section = ({ children, title }: { children: ReactNode; title: string }) => (
	<section className='flex flex-col gap-4'>
		<h3 className='border-b border-foreground pb-2 text-xs font-semibold'>{title}</h3>
		{children}
	</section>
);

/** Profile, appearance, components and updates, opened from the button fixed at the bottom right. */
export const SettingsDialog = () => {
	const settings = useSettings(state => state.settings);
	const save = useSettings(state => state.save);
	const t = useTranslate();
	if (settings === null) return null;

	return (
		<Dialog>
			<DialogTrigger render={<Button aria-label={t('shell.openSettings')} className='fixed right-6 bottom-6' size='icon' variant='outline' />}>
				<SettingsIcon />
			</DialogTrigger>
			<DialogContent className='max-h-[85vh] overflow-y-auto sm:max-w-2xl' showCloseButton={false}>
				<div className='flex items-center justify-between'>
					<DialogTitle className='font-heading text-2xl font-medium'>{t('shell.openSettings')}</DialogTitle>
					<DialogClose render={<Button aria-label={t('shared.close')} size='icon' variant='ghost' />}>
						<XIcon />
					</DialogClose>
				</div>
				<Section title={t('settings.profile')}>
					<AvatarPicker removable />
					<NameForm submitLabel={t('settings.saveName')} />
				</Section>
				<Section title={t('settings.appearance')}>
					<ChoiceField
						label={t('settings.language')}
						onChange={language => void save({ language })}
						options={LANGUAGES.map(language => ({ label: t(`settings.language.${language}`), value: language }))}
						value={settings.language}
					/>
					<ChoiceField
						label={t('settings.theme')}
						onChange={theme => void save({ theme })}
						options={THEMES.map(theme => ({ label: t(`settings.theme.${theme}`), value: theme }))}
						value={settings.theme}
					/>
				</Section>
				<Section title={t('settings.components')}>
					<LibreOfficeCard />
				</Section>
				<Section title={t('settings.updates')}>
					<UpdatesSection />
				</Section>
			</DialogContent>
		</Dialog>
	);
};
