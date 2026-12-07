import { componentIdSchema, componentStatusSchema } from '@kibo/components/contract';
import { appUpdateStatusSchema, type JsonValue } from '@kibo/core';
import { fileInfoSchema, thumbnailSchema, thumbnailsInputSchema } from '@kibo/files/contract';
import { compressImagesInputSchema, convertImagesInputSchema } from '@kibo/image/contract';
import { convertToPdfInputSchema } from '@kibo/office/contract';
import {
	compressPdfsInputSchema,
	mergePdfsInputSchema,
	organizePdfInputSchema,
	passwordPdfsInputSchema,
	pdfFromImagesInputSchema,
	pdfToImagesInputSchema,
	splitPdfInputSchema,
	stampPdfsInputSchema,
} from '@kibo/pdf/contract';
import { settingsPatchSchema, settingsSchema } from '@kibo/settings';
import { z } from 'zod';

/** One request/response channel: its `domain:action` name, the payload it accepts and the value it answers with. */
export type ChannelSpec<P extends z.ZodType<JsonValue> = z.ZodType<JsonValue>, V extends z.ZodType<JsonValue> = z.ZodType<JsonValue>> = {
	name: string;
	payload: P;
	value: V;
};

const channel = <P extends z.ZodType<JsonValue>, V extends z.ZodType<JsonValue>>(name: string, payload: P, value: V): ChannelSpec<P, V> => ({ name, payload, value });

export const appInfoSchema = z.object({
	name: z.string(),
	platform: z.enum(['darwin', 'linux', 'win32']),
	version: z.string(),
});
export type AppInfo = z.output<typeof appInfoSchema>;

/**
 * Request/response channels, named `domain:action`, one handler each in the main process. The main process validates a
 * payload with `payload`, and the preload validates the answer with `value`, so nothing crosses IPC unchecked.
 */
export const CHANNELS = {
	app: { info: channel('app:info', z.null(), appInfoSchema) },
	components: {
		/** Stops an install in progress; false when there is none. */
		cancel: channel('components:cancel', z.object({ id: componentIdSchema }), z.boolean()),
		/** Downloads and unpacks the component, only when the user asks; answers when it ends and progress arrives as events. */
		install: channel('components:install', z.object({ id: componentIdSchema }), componentStatusSchema),
		remove: channel('components:remove', z.object({ id: componentIdSchema }), componentStatusSchema),
		status: channel('components:status', z.object({ id: componentIdSchema }), componentStatusSchema),
	},
	files: {
		/** Records files dropped on the window. Only the preload calls it, with paths it read from real `File` objects. */
		allowDropped: channel('files:allow-dropped', z.object({ paths: z.array(z.string()) }), z.object({ paths: z.array(z.string()) })),
		/** Name, size and PDF page count of files the user picked or a task created. */
		info: channel('files:info', z.object({ paths: z.array(z.string()).min(1) }), z.object({ files: z.array(fileInfoSchema) })),
		/** Opens the native file dialog. Only the files it returns can be used by tasks. */
		pickFiles: channel('files:pick-files', z.object({ extensions: z.array(z.string()), multiple: z.boolean() }), z.object({ paths: z.array(z.string()) })),
		/** Opens the native folder dialog; `path` is null when the user cancels. */
		pickFolder: channel('files:pick-folder', z.null(), z.object({ path: z.string().nullable() })),
		/** Opens the folder of a picked or created file in the system file manager, with the file selected. */
		showInFolder: channel('files:show-in-folder', z.object({ path: z.string() }), z.null()),
		/** Small pictures of an image or of some PDF pages, for files the user chose or a task created. */
		thumbnails: channel('files:thumbnails', thumbnailsInputSchema, z.object({ thumbnails: z.array(thumbnailSchema) })),
	},
	image: {
		/** Starts compressing PNG, JPG, WebP, AVIF and GIF files, and optimizes SVG files, picked with the file dialog; progress arrives as task events. */
		compress: channel('image:compress', compressImagesInputSchema, z.object({ taskId: z.string() })),
		/** Starts converting and/or resizing the picked images; progress arrives as task events. */
		convert: channel('image:convert', convertImagesInputSchema, z.object({ taskId: z.string() })),
	},
	office: {
		/** Starts converting the picked Word documents and PowerPoint presentations to PDF; needs the `libreoffice` component. Progress arrives as task events. */
		convert: channel('office:convert', convertToPdfInputSchema, z.object({ taskId: z.string() })),
	},
	pdf: {
		/** Starts compressing the picked PDFs (their embedded images) one by one; progress arrives as task events. */
		compress: channel('pdf:compress', compressPdfsInputSchema, z.object({ taskId: z.string() })),
		/** Starts making one PDF out of the picked images, in the given order; progress arrives as task events. */
		fromImages: channel('pdf:from-images', pdfFromImagesInputSchema, z.object({ taskId: z.string() })),
		/** Starts merging the picked PDFs, in the given order, into one; progress arrives as task events. */
		merge: channel('pdf:merge', mergePdfsInputSchema, z.object({ taskId: z.string() })),
		/** Starts saving the chosen pages of the picked PDF, in order and turned; progress arrives as task events. */
		organize: channel('pdf:organize', organizePdfInputSchema, z.object({ taskId: z.string() })),
		/** Starts adding a watermark and/or page numbers to the picked PDFs; progress arrives as task events. */
		stamp: channel('pdf:stamp', stampPdfsInputSchema, z.object({ taskId: z.string() })),
		/** Starts saving password protected copies of the picked PDFs; progress arrives as task events. */
		protect: channel('pdf:protect', passwordPdfsInputSchema, z.object({ taskId: z.string() })),
		/** Starts saving copies without password, given the password that opens the PDFs. */
		unlock: channel('pdf:unlock', passwordPdfsInputSchema, z.object({ taskId: z.string() })),
		/** Starts splitting the picked PDF into one file per page range; progress arrives as task events. */
		split: channel('pdf:split', splitPdfInputSchema, z.object({ taskId: z.string() })),
		/** Starts saving every page of the picked PDFs as an image; progress arrives as task events. */
		toImages: channel('pdf:to-images', pdfToImagesInputSchema, z.object({ taskId: z.string() })),
	},
	settings: {
		get: channel('settings:get', z.null(), settingsSchema),
		/** The profile picture as a data URL; null when there is none. */
		getAvatar: channel('settings:get-avatar', z.null(), z.object({ dataUrl: z.string().nullable() })),
		removeAvatar: channel('settings:remove-avatar', z.null(), settingsSchema),
		/** Copies a picture picked with the file dialog (PNG, JPG or WebP) as the profile picture. */
		setAvatar: channel('settings:set-avatar', z.object({ path: z.string() }), settingsSchema),
		update: channel('settings:update', settingsPatchSchema, settingsSchema),
	},
	tasks: {
		/** Stops a queued or running task; false when it already ended. */
		cancel: channel('tasks:cancel', z.object({ taskId: z.string() }), z.boolean()),
	},
	updates: {
		check: channel('updates:check', z.null(), appUpdateStatusSchema),
		install: channel('updates:install', z.null(), z.null()),
		status: channel('updates:status', z.null(), appUpdateStatusSchema),
	},
} as const;

/** Channels the main process pushes to the renderer. */
export const PUSH_CHANNELS = {
	components: { progress: 'components:progress' },
	tasks: { event: 'tasks:event' },
	updates: { status: 'updates:status-changed' },
} as const;
