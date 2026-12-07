import { useEffect } from 'react';
import { HomeScreen } from './features/home/home-screen';
import { useSystemTheme } from './shared/hooks/use-system-theme';
import { AppShell } from './shared/layout/app-shell';
import { useSettings } from './shared/stores/settings-store';

/** Loads the settings and shows the current screen inside the shared layout. */
export const App = () => {
	const language = useSettings(state => state.settings?.language);
	const load = useSettings(state => state.load);
	useSystemTheme();

	useEffect(() => {
		void load();
	}, [load]);

	useEffect(() => {
		if (language !== undefined) document.documentElement.lang = language;
	}, [language]);

	// Nothing is drawn until the language is known, so no text flashes in the wrong one.
	if (language === undefined) return null;

	return (
		<AppShell>
			<HomeScreen />
		</AppShell>
	);
};
