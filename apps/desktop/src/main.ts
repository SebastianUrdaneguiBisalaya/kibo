import { randomUUID } from 'node:crypto';
import { rmSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import path from 'node:path';
import { type ComponentStore, createComponentStore } from '@kibo/components';
import { type AllowedPaths, createAllowedPaths } from '@kibo/files';
import { resolveLocale, translate } from '@kibo/i18n';
import { PUSH_CHANNELS } from '@kibo/ipc';
import { createSettingsStore, type SettingsStore } from '@kibo/settings';
import { createTaskRunner, type TaskWorker } from '@kibo/tasks';
import { app, BrowserWindow, ipcMain, Menu, nativeTheme, net, protocol, session, shell } from 'electron';
import { autoUpdater } from 'electron-updater';
import { z } from 'zod';
import { APP_ORIGIN, appScheme, handleAppProtocol, isTrustedUrl } from './app-protocol.js';
import { openExternalUrl } from './external-links.js';
import { createFileReader } from './file-info';
import { registerIpc } from './ipc/register-ipc.js';
import { notify } from './notifications.js';
import { createElectronWorkers } from './tasks/electron-worker.js';
import { fetchLatestRelease, type ReleaseFetch } from './updates/latest-release.js';
import { createUpdateService, type Downloader, type UpdateService, type UpdateStrategy } from './updates/update-service.js';
import { loadWindowState, trackWindowState, windowOptions } from './window-state.js';

const APP_ID = 'com.sebastianurdanegui.kibo';

// Must run before `ready`.
protocol.registerSchemesAsPrivileged([appScheme]);

let mainWindow: BrowserWindow | null = null;
let updates: UpdateService | null = null;
let components: ComponentStore | undefined;
let workers: ReturnType<typeof createElectronWorkers> | undefined;

const appPath = (...segments: string[]): string => path.join(app.getAppPath(), ...segments);

const showMainWindow = (): void => {
	if (mainWindow === null || mainWindow.isDestroyed()) {
		createMainWindow();
		return;
	}
	if (mainWindow.isMinimized()) mainWindow.restore();
	mainWindow.show();
	mainWindow.focus();
};

const createMainWindow = (): void => {
	const state = loadWindowState();
	const window = new BrowserWindow({
		...windowOptions(state),
		backgroundColor: nativeTheme.shouldUseDarkColors ? '#111111' : '#ffffff',
		icon: appPath('public', 'kibo-icon.png'),
		minHeight: 600,
		minWidth: 900,
		show: false,
		title: 'Kibo',
		webPreferences: {
			contextIsolation: true,
			nodeIntegration: false,
			preload: appPath('dist', 'preload.cjs'),
			sandbox: true,
			webSecurity: true,
		},
	});
	mainWindow = window;
	trackWindowState(window);
	if (state.isMaximized) window.maximize();
	window.once('ready-to-show', () => window.show());
	window.on('closed', () => {
		if (mainWindow === window) mainWindow = null;
	});

	// Only the app's own pages load here; every other link goes to the browser or mail client.
	window.webContents.setWindowOpenHandler(({ url }) => {
		openExternalUrl(url, shell.openExternal);
		return { action: 'deny' };
	});
	window.webContents.on('will-navigate', (event, url) => {
		if (isTrustedUrl(url)) return;
		event.preventDefault();
		openExternalUrl(url, shell.openExternal);
	});

	window.loadURL(`${APP_ORIGIN}/`).catch((error: Error) => console.error('Failed to load the app', error));
};

// electron-updater against the GitHub Releases in `build.publish`: downloads in the background and installs on quit.
const electronDownloader = (): Downloader => {
	autoUpdater.autoDownload = true;
	autoUpdater.autoInstallOnAppQuit = true;
	// Its own logger prints every step; failures already reach the update status.
	autoUpdater.logger = null;
	return {
		check: async () => {
			await autoUpdater.checkForUpdates();
		},
		install: () => autoUpdater.quitAndInstall(),
		subscribe: listener => {
			autoUpdater.on('update-available', info => listener({ type: 'available', version: info.version }));
			autoUpdater.on('update-not-available', () => listener({ type: 'notAvailable' }));
			autoUpdater.on('update-downloaded', info => listener({ type: 'downloaded', version: info.version }));
			autoUpdater.on('error', error => listener({ error, type: 'error' }));
		},
	};
};

// `net.fetch` honours the system proxy; its JSON answer is checked to be plain JSON before it is used.
const githubFetch: ReleaseFetch = async (url, init) => {
	const response = await net.fetch(url, init);
	return { json: async () => z.json().parse(await response.json()), ok: response.ok, status: response.status };
};

// Squirrel.Mac only installs updates signed with an Apple Developer ID (Kibo is ad-hoc signed), so macOS points the user
// at the newest release to download by hand. A development run doesn't update.
const updateStrategy = (): UpdateStrategy => {
	if (!app.isPackaged) return { kind: 'unsupported' };
	if (process.platform === 'win32') return { downloader: electronDownloader(), kind: 'download' };
	return { kind: 'notify', latestRelease: () => fetchLatestRelease(githubFetch) };
};

const createUpdates = (): UpdateService =>
	createUpdateService({
		currentVersion: app.getVersion(),
		now: () => new Date(),
		onStatus: status => {
			for (const window of BrowserWindow.getAllWindows()) window.webContents.send(PUSH_CHANNELS.updates.status, status);
		},
		setTimer: (callback, ms) => {
			const timer = setTimeout(callback, ms);
			return () => clearTimeout(timer);
		},
		strategy: updateStrategy(),
	});

// Each task runs in its own utility process; the rest wait their turn. The window and a notification hear how it ends.
const createTasks = (settings: SettingsStore, spawn: () => TaskWorker, allowedPaths: AllowedPaths) =>
	createTaskRunner({
		maxConcurrent: Math.max(1, availableParallelism() - 1),
		newId: randomUUID,
		onEvent: event => {
			for (const window of BrowserWindow.getAllWindows()) window.webContents.send(PUSH_CHANNELS.tasks.event, event);
			if (event.type !== 'finished' || event.status === 'cancelled') return;
			// What a task created may be asked about and shown, like a file the user picked.
			for (const output of event.outputs) allowedPaths.allowFile(output.path);
			const key = event.status === 'failed' ? 'notifications.taskFailed' : event.outputs.length === 0 ? 'notifications.taskNoOutput' : 'notifications.taskDone';
			settings
				.read()
				.then(({ language }) => notify({ body: translate(language, key), onClick: showMainWindow, title: 'Kibo' }))
				.catch((error: Error) => console.error('Failed to notify', error));
		},
		spawn,
	});

// Optional components live in the data folder, so deleting it removes them too. `net.fetch` honours the system proxy.
const createComponents = (): ComponentStore =>
	createComponentStore({
		arch: process.arch,
		fetch: (url, init) => net.fetch(url, init),
		onProgress: progress => {
			for (const window of BrowserWindow.getAllWindows()) window.webContents.send(PUSH_CHANNELS.components.progress, progress);
		},
		platform: process.platform,
		root: path.join(app.getPath('userData'), 'components'),
	});

const platform = (): 'darwin' | 'win32' => (process.platform === 'win32' ? 'win32' : 'darwin');

// The same data folder in development and in the packaged app.
app.setPath('userData', path.join(app.getPath('appData'), 'Kibo'));

if (process.platform === 'win32') app.setAppUserModelId(APP_ID);

// Ctrl+C, `kill` and closing the terminal quit the app like Cmd+Q does, so nothing is left running.
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(signal, () => app.quit());

if (!app.requestSingleInstanceLock()) {
	app.quit();
} else {
	app.on('second-instance', showMainWindow);

	app.whenReady().then(async () => {
		// Nothing needs a permission yet (notifications are sent by the main process), so every request is denied.
		session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false));
		session.defaultSession.setPermissionCheckHandler(() => false);

		handleAppProtocol(appPath('dist', 'renderer'));
		if (app.isPackaged && process.platform !== 'darwin') Menu.setApplicationMenu(null);
		if (!app.isPackaged && process.platform === 'darwin') app.dock?.setIcon(appPath('public', 'kibo-icon.png'));

		const store = createSettingsStore({ defaultLanguage: resolveLocale(app.getLocale()), dir: app.getPath('userData') });
		// The chosen theme drives `prefers-color-scheme`, so the page, the native dialogs and the menus agree.
		nativeTheme.themeSource = (await store.read()).theme;
		const settings: SettingsStore = {
			...store,
			update: async patch => {
				const result = await store.update(patch);
				if (result.ok) nativeTheme.themeSource = result.value.theme;
				return result;
			},
		};
		updates = createUpdates();
		components = createComponents();
		components.cleanUp().catch((error: Error) => console.error('Failed to clean up components', error));
		workers = createElectronWorkers(appPath('dist', 'task-worker.js'));
		// Temporary files of the tasks; whatever a stopped one left is removed on start.
		const tempDir = path.join(app.getPath('userData'), 'tmp');
		rmSync(tempDir, { force: true, recursive: true });
		const allowedPaths = createAllowedPaths();
		registerIpc(
			{ ipc: { handle: (channel, listener) => ipcMain.handle(channel, (event, payload) => listener(event, payload)) }, isTrusted: isTrustedUrl },
			{
				allowedPaths,
				fileReader: createFileReader(appPath('dist', 'info-worker.js')),
				showInFolder: file => shell.showItemInFolder(file),
				components,
				info: { name: app.getName(), platform: platform(), version: app.getVersion() },
				settings,
				tasks: createTasks(settings, workers.spawn, allowedPaths),
				tempDir,
				updates,
			}
		);

		createMainWindow();
		updates.start();
	});

	app.on('before-quit', () => {
		updates?.stop();
		components?.dispose();
		workers?.killAll();
	});
	app.on('window-all-closed', () => {
		if (process.platform !== 'darwin') app.quit();
	});
	app.on('activate', showMainWindow);
}
