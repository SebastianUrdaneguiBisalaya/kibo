import { Brand } from '../../shared/components/brand';
import { useTranslate } from '../../shared/hooks/use-translate';
import { AvatarPicker } from '../profile/avatar-picker';
import { NameForm } from '../profile/name-form';

/** Shown until there is a name: asks for it (required) and for an optional picture. */
export const OnboardingScreen = () => {
	const t = useTranslate();

	return (
		<main className='mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center gap-8 px-12 py-10'>
			<Brand />
			<h1 className='font-heading text-5xl font-medium tracking-tight'>{t('onboarding.title')}</h1>
			<NameForm autoFocus inputClassName='h-14 text-2xl md:text-2xl' submitLabel={t('onboarding.start')}>
				<AvatarPicker />
			</NameForm>
		</main>
	);
};
