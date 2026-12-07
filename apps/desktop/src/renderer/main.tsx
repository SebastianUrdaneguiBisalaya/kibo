import type { AppUpdateStatus } from '@kibo/core';
import { Button } from '@kibo/ui/components/button';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

const App = () => {
	const [status, setStatus] = useState<AppUpdateStatus | null>(null);

	useEffect(() => {
		window.desktop.updates.status().then(result => result.ok && setStatus(result.value));
		return window.desktop.updates.onStatus(setStatus);
	}, []);

	return (
		<main className='flex min-h-screen flex-col items-center justify-center gap-4'>
			<h1 className='text-2xl font-semibold'>Kibo</h1>
			<p className='text-sm text-muted-foreground'>Update: {status?.state ?? '...'}</p>
			<Button onClick={() => window.desktop.updates.check()}>Check for updates</Button>
		</main>
	);
};

const root = document.getElementById('root');
if (root !== null) createRoot(root).render(<App />);
