import { useTranslate } from '../../shared/hooks/use-translate';
import { useSettings } from '../../shared/stores/settings-store';

/** The first screen: greets the user by name. */
export const HomeScreen = () => {
	const name = useSettings(state => state.settings?.name ?? '');
	const t = useTranslate();

	return <h1 className='max-w-xl font-heading text-3xl font-semibold'>{name === '' ? t('shell.greeting') : t('shell.greetingNamed', { name })}</h1>;
};
