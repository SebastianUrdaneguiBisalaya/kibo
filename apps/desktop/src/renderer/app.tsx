import { useEffect } from 'react';
import { HomeScreen } from './features/home/home-screen';
import { OnboardingScreen } from './features/onboarding/onboarding-screen';
import { ResultsScreen } from './features/tasks/results-screen';
import { useTasks } from './features/tasks/tasks-store';
import { useLocale } from './shared/hooks/use-locale';
import { useSystemTheme } from './shared/hooks/use-system-theme';
import { useTranslate } from './shared/hooks/use-translate';
import { useTranslateIssue } from './shared/hooks/use-translate-issue';
import { AppShell } from './shared/layout/app-shell';
import { useSettings } from './shared/stores/settings-store';

/** Loads the settings, then shows the onboarding until there is a name and afterwards the current screen inside the shared layout. */
export const App = () => {
	const name = useSettings(state => state.settings?.name);
	const locale = useLocale();
	const load = useSettings(state => state.load);
	const loadIssue = useSettings(state => state.loadIssue);
	const translateIssue = useTranslateIssue();
	useSystemTheme();
	const t = useTranslate();
	const title = t('shell.windowTitle');

	// The window takes the title of the page.
	useEffect(() => {
		document.title = title;
	}, [title]);
	const listen = useTasks(state => state.listen);
	const dismiss = useTasks(state => state.dismiss);
	const viewing = useTasks(state => state.viewing);
	const task = useTasks(state => (state.viewing === null ? undefined : state.tasks[state.viewing]));

	useEffect(() => listen(), [listen]);

	useEffect(() => {
		void load();
	}, [load]);

	useEffect(() => {
		document.documentElement.lang = locale;
	}, [locale]);

	// A failure is shown instead of leaving an empty window.
	if (loadIssue !== null) return <p className='p-12 text-destructive'>{translateIssue(loadIssue)}</p>;
	// Nothing is drawn until the language is known, so no text flashes in the wrong one.
	if (name === undefined) return null;
	if (name === '') return <OnboardingScreen />;

	return (
		<AppShell>
			{viewing !== null && task?.finished && task.details ? <ResultsScreen compresses={task.details.compresses} finished={task.finished} onDone={() => dismiss(viewing)} /> : <HomeScreen />}
		</AppShell>
	);
};
