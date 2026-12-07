import { useEffect } from 'react';

/**
 * Keeps the `dark` class of the page in step with `prefers-color-scheme`, which the main process sets from the chosen
 * theme (light, dark or the system's).
 */
export const useSystemTheme = (): void => {
	useEffect(() => {
		const query = window.matchMedia('(prefers-color-scheme: dark)');
		const apply = () => document.documentElement.classList.toggle('dark', query.matches);
		apply();
		query.addEventListener('change', apply);
		return () => query.removeEventListener('change', apply);
	}, []);
};
