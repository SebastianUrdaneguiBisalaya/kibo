import { createRoot } from 'react-dom/client';
import { App } from './app';
import { AppToaster } from './shared/layout/app-toaster';
import { ErrorRecovery } from './shared/layout/error-recovery';

const root = document.getElementById('root');
if (root !== null)
	createRoot(root).render(
		<>
			<ErrorRecovery>
				<App />
			</ErrorRecovery>
			{/* Apart, so an error in a toast does not take the screen with it, nor the other way round. */}
			<ErrorRecovery>
				<AppToaster />
			</ErrorRecovery>
		</>
	);
