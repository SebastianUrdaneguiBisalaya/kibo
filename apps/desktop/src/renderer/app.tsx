import { useEffect } from 'react';
import { HomeScreen } from './features/home/home-screen';
import { useLocale } from './shared/hooks/use-locale';
import { useSystemTheme } from './shared/hooks/use-system-theme';
import { AppShell } from './shared/layout/app-shell';
import { useSettings } from './shared/stores/settings-store';

/** Loads the settings and shows the current screen inside the shared layout. */
export const App = () => {
	const loaded = useSettings(state => state.settings !== null);
	const locale = useLocale();
	const load = useSettings(state => state.load);
	useSystemTheme();

	useEffect(() => {
		void load();
	}, [load]);

	useEffect(() => {
		document.documentElement.lang = locale;
	}, [locale]);

	// Nothing is drawn until the language is known, so no text flashes in the wrong one.
	if (!loaded) return null;

	return (
		<AppShell>
			<HomeScreen />
		</AppShell>
	);
};
