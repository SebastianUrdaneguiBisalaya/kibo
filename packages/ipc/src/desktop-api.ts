import { type ComponentId, type ComponentProgress, type ComponentStatus, componentProgressSchema } from '@kibo/components/contract';
import { type AppUpdateStatus, appUpdateStatusSchema, fail, type JsonValue, parseResult, type Result } from '@kibo/core';
import type { FileInfo, Thumbnail, ThumbnailsInput } from '@kibo/files/contract';
import type { CompressImagesInput, ConvertImagesInput } from '@kibo/image/contract';
import type { ConvertToPdfInput } from '@kibo/office/contract';
import type { CompressPdfsInput, MergePdfsInput, OrganizePdfInput, PasswordPdfsInput, PdfFromImagesInput, PdfToImagesInput, SplitPdfInput, StampPdfsInput } from '@kibo/pdf/contract';
import type { Settings, SettingsPatch } from '@kibo/settings';
import { type TaskEvent, taskEventSchema } from '@kibo/tasks';
import { z } from 'zod';
import { type AppInfo, CHANNELS, type ChannelSpec, PUSH_CHANNELS } from './contract';

/** What the preload gives the renderer as `window.desktop`: small typed functions, never `ipcRenderer` itself. */
export type DesktopApi = {
	app: {
		info: () => Promise<Result<AppInfo>>;
	};
	components: {
		cancel: (id: ComponentId) => Promise<Result<boolean>>;
		/** Only call it after the user asks: it downloads hundreds of MB. Resolves when the install ends. */
		install: (id: ComponentId) => Promise<Result<ComponentStatus>>;
		/** Calls `listener` while a component installs; returns a function that stops listening. */
		onProgress: (listener: (progress: ComponentProgress) => void) => () => void;
		remove: (id: ComponentId) => Promise<Result<ComponentStatus>>;
		status: (id: ComponentId) => Promise<Result<ComponentStatus>>;
	};
	files: {
		/** Allows files dropped on the window and returns their paths; folders are left out. */
		drop: (files: File[]) => Promise<Result<{ paths: string[] }>>;
		/** Every path must be a picked file or a task output. */
		info: (paths: string[]) => Promise<Result<{ files: FileInfo[] }>>;
		/** Native file dialog; `paths` is empty when the user cancels. */
		pickFiles: (options: { extensions: string[]; multiple: boolean }) => Promise<Result<{ paths: string[] }>>;
		pickFolder: () => Promise<Result<{ path: string | null }>>;
		showInFolder: (path: string) => Promise<Result<null>>;
		/** Up to 20 pages per call; an image is page 1. */
		thumbnails: (input: ThumbnailsInput) => Promise<Result<{ thumbnails: Thumbnail[] }>>;
	};
	image: {
		/** Every path must come from `files.pickFiles` and `outputDir` from `files.pickFolder`. */
		compress: (input: CompressImagesInput) => Promise<Result<{ taskId: string }>>;
		/** Every path must come from `files.pickFiles` and `outputDir` from `files.pickFolder`. */
		convert: (input: ConvertImagesInput) => Promise<Result<{ taskId: string }>>;
	};
	office: {
		/** Every path must come from `files.pickFiles` and `outputDir` from `files.pickFolder`. Answers `office.componentMissing` without LibreOffice. */
		convert: (input: ConvertToPdfInput) => Promise<Result<{ taskId: string }>>;
	};
	pdf: {
		/** Every path must come from `files.pickFiles` and `outputDir` from `files.pickFolder`. */
		compress: (input: CompressPdfsInput) => Promise<Result<{ taskId: string }>>;
		/** Every path must come from `files.pickFiles` and `outputDir` from `files.pickFolder`. */
		fromImages: (input: PdfFromImagesInput) => Promise<Result<{ taskId: string }>>;
		/** Every path must come from `files.pickFiles` and `outputDir` from `files.pickFolder`. */
		merge: (input: MergePdfsInput) => Promise<Result<{ taskId: string }>>;
		/** `path` must come from `files.pickFiles` and `outputDir` from `files.pickFolder`. */
		organize: (input: OrganizePdfInput) => Promise<Result<{ taskId: string }>>;
		/** `path` must come from `files.pickFiles` and `outputDir` from `files.pickFolder`. */
		protect: (input: PasswordPdfsInput) => Promise<Result<{ taskId: string }>>;
		unlock: (input: PasswordPdfsInput) => Promise<Result<{ taskId: string }>>;
		stamp: (input: StampPdfsInput) => Promise<Result<{ taskId: string }>>;
		/** `path` must come from `files.pickFiles` and `outputDir` from `files.pickFolder`. */
		split: (input: SplitPdfInput) => Promise<Result<{ taskId: string }>>;
		/** Every path must come from `files.pickFiles` and `outputDir` from `files.pickFolder`. */
		toImages: (input: PdfToImagesInput) => Promise<Result<{ taskId: string }>>;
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
	/** The path on disk of a `File` the user gave the page; empty for one made by a script. `webUtils.getPathForFile` fits it. */
	pathForFile: (file: File) => string;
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
		components: {
			cancel: id => call(CHANNELS.components.cancel, { id }),
			install: id => call(CHANNELS.components.install, { id }),
			onProgress: listener =>
				transport.subscribe(PUSH_CHANNELS.components.progress, data => {
					const parsed = componentProgressSchema.safeParse(data);
					if (parsed.success) listener(parsed.data);
				}),
			remove: id => call(CHANNELS.components.remove, { id }),
			status: id => call(CHANNELS.components.status, { id }),
		},
		files: {
			// The renderer hands over `File` objects, never path strings, so it cannot allow a path it made up.
			drop: files => call(CHANNELS.files.allowDropped, { paths: files.map(file => transport.pathForFile(file)).filter(path => path !== '') }),
			info: paths => call(CHANNELS.files.info, { paths }),
			pickFiles: options => call(CHANNELS.files.pickFiles, options),
			pickFolder: () => call(CHANNELS.files.pickFolder, null),
			showInFolder: path => call(CHANNELS.files.showInFolder, { path }),
			thumbnails: input => call(CHANNELS.files.thumbnails, input),
		},
		image: { compress: input => call(CHANNELS.image.compress, input), convert: input => call(CHANNELS.image.convert, input) },
		office: { convert: input => call(CHANNELS.office.convert, input) },
		pdf: {
			compress: input => call(CHANNELS.pdf.compress, input),
			fromImages: input => call(CHANNELS.pdf.fromImages, input),
			merge: input => call(CHANNELS.pdf.merge, input),
			organize: input => call(CHANNELS.pdf.organize, input),
			split: input => call(CHANNELS.pdf.split, input),
			stamp: input => call(CHANNELS.pdf.stamp, input),
			protect: input => call(CHANNELS.pdf.protect, input),
			unlock: input => call(CHANNELS.pdf.unlock, input),
			toImages: input => call(CHANNELS.pdf.toImages, input),
		},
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
