import { type AppUpdateStatus, appUpdateStatusSchema, fail, type JsonValue, parseResult, type Result } from '@kibo/core';
import { z } from 'zod';
import { type AppInfo, CHANNELS, type ChannelSpec, PUSH_CHANNELS } from './contract';

/** What the preload gives the renderer as `window.desktop`: small typed functions, never `ipcRenderer` itself. */
export type DesktopApi = {
	app: {
		info: () => Promise<Result<AppInfo>>;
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
