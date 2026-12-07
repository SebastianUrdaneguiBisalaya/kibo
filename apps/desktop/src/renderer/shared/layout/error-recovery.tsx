import { Button } from '@kibo/ui/components/button';
import { toast } from '@kibo/ui/components/toast';
import type { ReactNode } from 'react';
import { useTasks } from '../../features/tasks/tasks-store';
import { Brand } from '../components/brand';
import { useTranslate } from '../hooks/use-translate';
import { ErrorBoundary } from './error-boundary';

const ErrorScreen = () => {
	const t = useTranslate();

	return (
		<main className='mx-auto flex min-h-screen w-full max-w-xl flex-col items-start justify-center gap-8 px-12 py-10'>
			<Brand />
			<h1 className='font-heading text-5xl font-medium tracking-tight'>{t('recovery.title')}</h1>
			<p className='text-muted-foreground'>{t('recovery.description')}</p>
			<Button onClick={() => window.location.reload()}>{t('recovery.reload')}</Button>
		</main>
	);
};

/**
 * Keeps an interface error from leaving an empty window: it goes back to the home, where the added files still are, and
 * says so in a toast. If it happens again, it offers to reload.
 */
export const ErrorRecovery = ({ children }: { children: ReactNode }) => {
	const view = useTasks(state => state.view);
	const t = useTranslate();

	const recover = () => {
		view(null);
		toast.add({ id: 'recovered', title: t('recovery.toast'), type: 'error' });
	};

	return (
		<ErrorBoundary fallback={<ErrorScreen />} onRecover={recover}>
			{children}
		</ErrorBoundary>
	);
};
