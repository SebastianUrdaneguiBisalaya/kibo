import { ok } from '@kibo/core';
import { CHANNELS, type HandlerContext, handleRequest } from '@kibo/ipc';
import type { UpdateService } from '../updates/update-service';

export type AppInfoSource = { name: string; platform: 'darwin' | 'linux' | 'win32'; version: string };

/** Connects every IPC channel to its service. Handlers only call into packages and services; no logic lives here. */
export const registerIpc = (context: HandlerContext, services: { info: AppInfoSource; updates: UpdateService }): void => {
	handleRequest(context, CHANNELS.app.info, () => Promise.resolve(ok(services.info)));
	handleRequest(context, CHANNELS.updates.status, () => Promise.resolve(ok(services.updates.status())));
	handleRequest(context, CHANNELS.updates.check, async () => ok(await services.updates.check()));
	handleRequest(context, CHANNELS.updates.install, () => {
		services.updates.install();
		return Promise.resolve(ok(null));
	});
};
