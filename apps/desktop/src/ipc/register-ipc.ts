import { ok } from '@kibo/core';
import type { AllowedPaths } from '@kibo/files';
import { CHANNELS, type HandlerContext, handleRequest } from '@kibo/ipc';
import type { TaskRunner } from '@kibo/tasks';
import { pickFiles, pickFolder } from '../dialogs';
import type { UpdateService } from '../updates/update-service';

export type AppInfoSource = { name: string; platform: 'darwin' | 'linux' | 'win32'; version: string };

type Services = { allowedPaths: AllowedPaths; info: AppInfoSource; tasks: TaskRunner; updates: UpdateService };

/** Connects every IPC channel to its service. Handlers only call into packages and services; no logic lives here. */
export const registerIpc = (context: HandlerContext, { allowedPaths, info, tasks, updates }: Services): void => {
	handleRequest(context, CHANNELS.app.info, () => Promise.resolve(ok(info)));
	handleRequest(context, CHANNELS.files.pickFiles, async options => ok({ paths: await pickFiles(allowedPaths, options) }));
	handleRequest(context, CHANNELS.files.pickFolder, async () => ok({ path: await pickFolder(allowedPaths) }));
	handleRequest(context, CHANNELS.tasks.cancel, ({ taskId }) => Promise.resolve(ok(tasks.cancel(taskId))));
	handleRequest(context, CHANNELS.updates.status, () => Promise.resolve(ok(updates.status())));
	handleRequest(context, CHANNELS.updates.check, async () => ok(await updates.check()));
	handleRequest(context, CHANNELS.updates.install, () => {
		updates.install();
		return Promise.resolve(ok(null));
	});
};
