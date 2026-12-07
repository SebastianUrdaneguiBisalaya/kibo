import { createRoot } from 'react-dom/client';
import { App } from './app';
import { AppToaster } from './shared/layout/app-toaster';

const root = document.getElementById('root');
if (root !== null)
	createRoot(root).render(
		<>
			<App />
			<AppToaster />
		</>
	);
