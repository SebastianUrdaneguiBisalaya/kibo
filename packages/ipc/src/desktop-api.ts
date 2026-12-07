import { type AppUpdateStatus, appUpdateStatusSchema, fail, type JsonValue, parseResult, type Result } from '@kibo/core';
import type { CompressImagesInput } from '@kibo/image/contract';
import type { CompressPdfsInput, MergePdfsInput, SplitPdfInput } from '@kibo/pdf/contract';
import type { Settings, SettingsPatch } from '@kibo/settings';
import { type TaskEvent, taskEventSchema } from '@kibo/tasks';
import { z } from 'zod';
import { type AppInfo, CHANNELS, type ChannelSpec, PUSH_CHANNELS } from './contract';

/** What the preload gives the renderer as `window.desktop`: small typed functions, never `ipcRenderer` itself. */
export type DesktopApi = {
	app: {
		info: () => Promise<Result<AppInfo>>;
	};
	files: {
		/** Native file dialog; `paths` is empty when the user cancels. */
		pickFiles: (options: { extensions: string[]; multiple: boolean }) => Promise<Result<{ paths: string[] }>>;
		pickFolder: () => Promise<Result<{ path: string | null }>>;
	};
	image: {
		/** Every path must come from `files.pickFiles` and `outputDir` from `files.pickFolder`. */
		compress: (input: CompressImagesInput) => Promise<Result<{ taskId: string }>>;
	};
	pdf: {
		/** Every path must come from `files.pickFiles` and `outputDir` from `files.pickFolder`. */
		compress: (input: CompressPdfsInput) => Promise<Result<{ taskId: string }>>;
		/** Every path must come from `files.pickFiles` and `outputDir` from `files.pickFolder`. */
		merge: (input: MergePdfsInput) => Promise<Result<{ taskId: string }>>;
		/** `path` must come from `files.pickFiles` and `outputDir` from `files.pickFolder`. */
		split: (input: SplitPdfInput) => Promise<Result<{ taskId: string }>>;
	};
	settings: {
		get: () => Promise<Result<Settings>>;
		getAvatar: () => Promise<Result<{ dataUrl: string | null }>>;
		removeAvatar: () => Promise<Result<Settings>>;
		/** `path` must come from `files.pickFiles`. */
		setAvatar: (path: string) => Promise<Result<Settings>>;
		update: (patch: SettingsPatch) => Promise<Result<Settings>>;
	};
	tasks: {
		cancel: (taskId: string) => Promise<Result<boolean>>;
		/** Calls `listener` on every task event (progress and end); returns a function that stops listening. */
		onEvent: (listener: (event: TaskEvent) => void) => () => void;
	};
	updates: {
		check: () => Promise<Result<AppUpdateStatus>>;
		install: () => Promise<Result<null>>;
		/** Calls `listener` on every status change; returns a function that stops listening. */
		onStatus: (listener: (status: AppUpdateStatus) => void) => () => void;
		status: () => Promise<Result<AppUpdateStatus>>;
	};
};

/** How the preload reaches the main process; `ipcRenderer.invoke` and `ipcRenderer.on` fit it. */
export type Transport = {
	invoke: (channel: string, payload: JsonValue) => Promise<JsonValue>;
	subscribe: (channel: string, listener: (data: JsonValue) => void) => () => void;
};

/** Builds `window.desktop` over a transport. Every answer is validated against its channel's schema before it is returned. */
export const createDesktopApi = (transport: Transport): DesktopApi => {
	const call = async <P extends z.ZodType<JsonValue>, V extends z.ZodType<JsonValue>>({ name, value }: ChannelSpec<P, V>, payload: z.output<P>): Promise<Result<z.output<V>>> => {
		try {
			return parseResult(value, await transport.invoke(name, payload));
		} catch (error) {
			return fail('internal', 'system.unexpected', { detail: `${name} failed: ${error instanceof Error ? error.message : String(error)}` });
		}
	};

	return {
		app: { info: () => call(CHANNELS.app.info, null) },
		files: {
			pickFiles: options => call(CHANNELS.files.pickFiles, options),
			pickFolder: () => call(CHANNELS.files.pickFolder, null),
		},
		image: { compress: input => call(CHANNELS.image.compress, input) },
		pdf: { compress: input => call(CHANNELS.pdf.compress, input), merge: input => call(CHANNELS.pdf.merge, input), split: input => call(CHANNELS.pdf.split, input) },
		settings: {
			get: () => call(CHANNELS.settings.get, null),
			getAvatar: () => call(CHANNELS.settings.getAvatar, null),
			removeAvatar: () => call(CHANNELS.settings.removeAvatar, null),
			setAvatar: path => call(CHANNELS.settings.setAvatar, { path }),
			update: patch => call(CHANNELS.settings.update, patch),
		},
		tasks: {
			cancel: taskId => call(CHANNELS.tasks.cancel, { taskId }),
			onEvent: listener =>
				transport.subscribe(PUSH_CHANNELS.tasks.event, data => {
					const parsed = taskEventSchema.safeParse(data);
					if (parsed.success) listener(parsed.data);
				}),
		},
		updates: {
			check: () => call(CHANNELS.updates.check, null),
			install: () => call(CHANNELS.updates.install, null),
			onStatus: listener =>
				transport.subscribe(PUSH_CHANNELS.updates.status, data => {
					const parsed = appUpdateStatusSchema.safeParse(data);
					if (parsed.success) listener(parsed.data);
				}),
			status: () => call(CHANNELS.updates.status, null),
		},
	};
};
