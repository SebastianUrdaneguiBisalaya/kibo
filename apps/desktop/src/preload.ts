// Bundled to CommonJS (dist/preload.cjs) on purpose: sandboxed preloads cannot be ES modules or require local files.
import { createDesktopApi } from '@kibo/ipc';
import { contextBridge, ipcRenderer, webUtils } from 'electron';

// Only the typed API built by @kibo/ipc: never `ipcRenderer`, a generic invoke or any Node API. Payloads are validated
// in the main process and answers here, so nothing crosses unchecked.
contextBridge.exposeInMainWorld(
	'desktop',
	createDesktopApi({
		invoke: (channel, payload) => ipcRenderer.invoke(channel, payload),
		pathForFile: file => webUtils.getPathForFile(file),
		subscribe: (channel, listener) => {
			const forward = (_event: Electron.IpcRendererEvent, data: Parameters<typeof listener>[0]) => listener(data);
			ipcRenderer.on(channel, forward);
			return () => ipcRenderer.removeListener(channel, forward);
		},
	})
);
