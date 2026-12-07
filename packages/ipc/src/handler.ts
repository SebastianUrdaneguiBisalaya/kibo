import { fail, type JsonValue, parseWith, type Result } from '@kibo/core';
import type { z } from 'zod';
import type { ChannelSpec } from './contract';

/** The part of an invoke event a handler needs; Electron's `IpcMainInvokeEvent` satisfies it. */
export type IpcSender = { senderFrame: { url: string } | null };

/** The part of `ipcMain` the handlers use, so any registrar (or a test fake) can stand in for it. */
export type IpcRegistrar = {
	handle: (channel: string, listener: (event: IpcSender, payload: JsonValue) => Promise<Result<JsonValue>>) => void;
};

export type HandlerContext = {
	ipc: IpcRegistrar;
	/** True only for the app's own origin. */
	isTrusted: (url: string) => boolean;
};

/**
 * Registers one channel with its checks: it rejects untrusted senders, validates the payload against the channel's
 * schema, and turns a thrown error into a failed `Result`, so nothing raw crosses IPC.
 */
export const handleRequest = <P extends z.ZodType<JsonValue>, V extends z.ZodType<JsonValue>>(
	context: HandlerContext,
	{ name, payload: payloadSchema }: ChannelSpec<P, V>,
	respond: (payload: z.output<P>) => Promise<Result<z.output<V>>>
): void => {
	context.ipc.handle(name, async (event, payload) => {
		const url = event.senderFrame?.url ?? '';
		if (!context.isTrusted(url)) return fail('internal', 'system.unexpected', { detail: `Refused ${name} from untrusted sender "${url}"` });

		const parsed = parseWith(payloadSchema, payload);
		if (!parsed.ok) return parsed;
		try {
			return await respond(parsed.value);
		} catch (error) {
			console.error(`IPC ${name} failed`, error);
			return fail('internal', 'system.unexpected', { detail: `${name} failed: ${error instanceof Error ? error.message : String(error)}` });
		}
	});
};
