import type { ComponentStore } from '@kibo/components';
import { fail, ok } from '@kibo/core';
import { type AllowedPaths, allowDroppedFiles, disallowedPaths } from '@kibo/files';
import { IMAGE_COMPRESS_KIND, IMAGE_CONVERT_KIND } from '@kibo/image/contract';
import { CHANNELS, type HandlerContext, handleRequest } from '@kibo/ipc';
import { OFFICE_CONVERT_KIND } from '@kibo/office/contract';
import { PDF_COMPRESS_KIND, PDF_FROM_IMAGES_KIND, PDF_MERGE_KIND, PDF_ORGANIZE_KIND, PDF_PROTECT_KIND, PDF_SPLIT_KIND, PDF_STAMP_KIND, PDF_TO_IMAGES_KIND, PDF_UNLOCK_KIND } from '@kibo/pdf/contract';
import type { SettingsStore } from '@kibo/settings';
import type { TaskRunner } from '@kibo/tasks';
import { pickFiles, pickFolder } from '../dialogs';
import type { FileReader } from '../file-info';
import type { UpdateService } from '../updates/update-service';

export type AppInfoSource = { name: string; platform: 'darwin' | 'win32'; version: string };

type Services = {
	allowedPaths: AllowedPaths;
	components: ComponentStore;
	fileReader: FileReader;
	showInFolder: (path: string) => void;
	info: AppInfoSource;
	settings: SettingsStore;
	tasks: TaskRunner;
	tempDir: string;
	updates: UpdateService;
};

/** Connects every IPC channel to its service. Handlers only call into packages and services; no logic lives here. */
export const registerIpc = (context: HandlerContext, { allowedPaths, components, fileReader, showInFolder, info, settings, tasks, tempDir, updates }: Services): void => {
	handleRequest(context, CHANNELS.app.info, () => Promise.resolve(ok(info)));
	handleRequest(context, CHANNELS.components.status, async ({ id }) => ok(await components.status(id)));
	handleRequest(context, CHANNELS.components.install, ({ id }) => components.install(id));
	handleRequest(context, CHANNELS.components.cancel, ({ id }) => Promise.resolve(ok(components.cancel(id))));
	handleRequest(context, CHANNELS.components.remove, ({ id }) => components.remove(id));
	handleRequest(context, CHANNELS.files.allowDropped, async ({ paths }) => ok({ paths: await allowDroppedFiles(allowedPaths, paths) }));
	handleRequest(context, CHANNELS.files.info, async ({ paths }) => {
		const refused = disallowedPaths(allowedPaths, { files: paths, folder: null });
		if (refused.length > 0) return fail('validation', 'file.notAllowed', { detail: `Not picked by the user: ${refused.join(', ')}`, field: 'paths' });
		const result = await fileReader.info(paths);
		return result.ok ? ok({ files: result.value }) : result;
	});
	handleRequest(context, CHANNELS.files.thumbnails, async input => {
		if (!allowedPaths.isAllowedFile(input.path)) return fail('validation', 'file.notAllowed', { detail: `"${input.path}" was not picked or created`, field: 'path' });
		const result = await fileReader.thumbnails(input);
		return result.ok ? ok({ thumbnails: result.value }) : result;
	});
	handleRequest(context, CHANNELS.files.showInFolder, ({ path }) => {
		if (!allowedPaths.isAllowedFile(path)) return Promise.resolve(fail('validation', 'file.notAllowed', { detail: `"${path}" was not picked or created`, field: 'path' }));
		showInFolder(path);
		return Promise.resolve(ok(null));
	});
	handleRequest(context, CHANNELS.files.pickFiles, async options => ok({ paths: await pickFiles(allowedPaths, options) }));
	handleRequest(context, CHANNELS.files.pickFolder, async () => ok({ path: await pickFolder(allowedPaths) }));
	handleRequest(context, CHANNELS.image.compress, input => {
		const refused = disallowedPaths(allowedPaths, { files: input.paths, folder: input.outputDir });
		if (refused.length > 0) return Promise.resolve(fail('validation', 'file.notAllowed', { detail: `Not picked by the user: ${refused.join(', ')}`, field: 'paths' }));
		return Promise.resolve(ok({ taskId: tasks.start({ input, kind: IMAGE_COMPRESS_KIND }) }));
	});
	handleRequest(context, CHANNELS.image.convert, input => {
		const refused = disallowedPaths(allowedPaths, { files: input.paths, folder: input.outputDir });
		if (refused.length > 0) return Promise.resolve(fail('validation', 'file.notAllowed', { detail: `Not picked by the user: ${refused.join(', ')}`, field: 'paths' }));
		return Promise.resolve(ok({ taskId: tasks.start({ input, kind: IMAGE_CONVERT_KIND }) }));
	});
	handleRequest(context, CHANNELS.office.convert, async input => {
		const refused = disallowedPaths(allowedPaths, { files: input.paths, folder: input.outputDir });
		if (refused.length > 0) return fail('validation', 'file.notAllowed', { detail: `Not picked by the user: ${refused.join(', ')}`, field: 'paths' });
		const binary = await components.binaryPath('libreoffice');
		if (binary === null) return fail('validation', 'office.componentMissing', { detail: 'LibreOffice is not installed' });
		return ok({ taskId: tasks.start({ input: { ...input, binary, tempDir }, kind: OFFICE_CONVERT_KIND }) });
	});
	handleRequest(context, CHANNELS.pdf.compress, input => {
		const refused = disallowedPaths(allowedPaths, { files: input.paths, folder: input.outputDir });
		if (refused.length > 0) return Promise.resolve(fail('validation', 'file.notAllowed', { detail: `Not picked by the user: ${refused.join(', ')}`, field: 'paths' }));
		return Promise.resolve(ok({ taskId: tasks.start({ input, kind: PDF_COMPRESS_KIND }) }));
	});
	handleRequest(context, CHANNELS.pdf.fromImages, input => {
		const refused = disallowedPaths(allowedPaths, { files: input.paths, folder: input.outputDir });
		if (refused.length > 0) return Promise.resolve(fail('validation', 'file.notAllowed', { detail: `Not picked by the user: ${refused.join(', ')}`, field: 'paths' }));
		return Promise.resolve(ok({ taskId: tasks.start({ input, kind: PDF_FROM_IMAGES_KIND }) }));
	});
	handleRequest(context, CHANNELS.pdf.merge, input => {
		const refused = disallowedPaths(allowedPaths, { files: [...new Set(input.pages.map(page => page.path))], folder: input.outputDir });
		if (refused.length > 0) return Promise.resolve(fail('validation', 'file.notAllowed', { detail: `Not picked by the user: ${refused.join(', ')}`, field: 'pages' }));
		return Promise.resolve(ok({ taskId: tasks.start({ input, kind: PDF_MERGE_KIND }) }));
	});
	handleRequest(context, CHANNELS.pdf.organize, input => {
		const refused = disallowedPaths(allowedPaths, { files: [input.path], folder: input.outputDir });
		if (refused.length > 0) return Promise.resolve(fail('validation', 'file.notAllowed', { detail: `Not picked by the user: ${refused.join(', ')}`, field: 'path' }));
		return Promise.resolve(ok({ taskId: tasks.start({ input, kind: PDF_ORGANIZE_KIND }) }));
	});
	handleRequest(context, CHANNELS.pdf.stamp, input => {
		const refused = disallowedPaths(allowedPaths, { files: input.paths, folder: input.outputDir });
		if (refused.length > 0) return Promise.resolve(fail('validation', 'file.notAllowed', { detail: `Not picked by the user: ${refused.join(', ')}`, field: 'paths' }));
		return Promise.resolve(ok({ taskId: tasks.start({ input, kind: PDF_STAMP_KIND }) }));
	});
	handleRequest(context, CHANNELS.pdf.protect, input => {
		const refused = disallowedPaths(allowedPaths, { files: input.paths, folder: input.outputDir });
		if (refused.length > 0) return Promise.resolve(fail('validation', 'file.notAllowed', { detail: `Not picked by the user: ${refused.join(', ')}`, field: 'paths' }));
		return Promise.resolve(ok({ taskId: tasks.start({ input, kind: PDF_PROTECT_KIND }) }));
	});
	handleRequest(context, CHANNELS.pdf.unlock, input => {
		const refused = disallowedPaths(allowedPaths, { files: input.paths, folder: input.outputDir });
		if (refused.length > 0) return Promise.resolve(fail('validation', 'file.notAllowed', { detail: `Not picked by the user: ${refused.join(', ')}`, field: 'paths' }));
		return Promise.resolve(ok({ taskId: tasks.start({ input, kind: PDF_UNLOCK_KIND }) }));
	});
	handleRequest(context, CHANNELS.pdf.split, input => {
		const refused = disallowedPaths(allowedPaths, { files: [input.path], folder: input.outputDir });
		if (refused.length > 0) return Promise.resolve(fail('validation', 'file.notAllowed', { detail: `Not picked by the user: ${refused.join(', ')}`, field: 'path' }));
		return Promise.resolve(ok({ taskId: tasks.start({ input, kind: PDF_SPLIT_KIND }) }));
	});
	handleRequest(context, CHANNELS.pdf.toImages, input => {
		const refused = disallowedPaths(allowedPaths, { files: input.paths, folder: input.outputDir });
		if (refused.length > 0) return Promise.resolve(fail('validation', 'file.notAllowed', { detail: `Not picked by the user: ${refused.join(', ')}`, field: 'paths' }));
		return Promise.resolve(ok({ taskId: tasks.start({ input, kind: PDF_TO_IMAGES_KIND }) }));
	});
	handleRequest(context, CHANNELS.settings.get, async () => ok(await settings.read()));
	handleRequest(context, CHANNELS.settings.getAvatar, async () => ok({ dataUrl: await settings.readAvatar() }));
	handleRequest(context, CHANNELS.settings.update, patch => settings.update(patch));
	handleRequest(context, CHANNELS.settings.removeAvatar, () => settings.removeAvatar());
	handleRequest(context, CHANNELS.settings.setAvatar, ({ path }) =>
		allowedPaths.isAllowedFile(path) ? settings.setAvatar(path) : Promise.resolve(fail('validation', 'file.notAllowed', { detail: `"${path}" was not picked by the user`, field: 'path' }))
	);
	handleRequest(context, CHANNELS.tasks.cancel, ({ taskId }) => Promise.resolve(ok(tasks.cancel(taskId))));
	handleRequest(context, CHANNELS.updates.status, () => Promise.resolve(ok(updates.status())));
	handleRequest(context, CHANNELS.updates.check, async () => ok(await updates.check()));
	handleRequest(context, CHANNELS.updates.install, () => {
		updates.install();
		return Promise.resolve(ok(null));
	});
};
