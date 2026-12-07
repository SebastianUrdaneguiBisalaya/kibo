import type { DesktopApi } from '@kibo/ipc';

declare global {
	interface Window {
		/** Exposed by the preload; the renderer's only way to reach the main process. */
		desktop: DesktopApi;
	}
}
