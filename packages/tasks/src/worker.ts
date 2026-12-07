import { fail, type JsonValue, type Result } from '@kibo/core';
import { type FileProgress, type TaskOutput, taskRequestSchema, type WorkerMessage } from './messages';

/** One kind of task: reads its input, works on files on disk, reports progress and returns the files it created. */
export type TaskHandler = (input: JsonValue, report: (progress: FileProgress) => void) => Promise<Result<TaskOutput>>;

/** The worker's side of the channel with the main process (Electron's `process.parentPort` fits it). */
export type WorkerPort = {
	onMessage: (listener: (data: JsonValue) => void) => void;
	postMessage: (message: WorkerMessage) => void;
};

/** Runs inside the worker process: waits for one request, runs its handler and reports the outcome. */
export const runTaskWorker = ({ handlers, port }: { handlers: Record<string, TaskHandler>; port: WorkerPort }): void => {
	port.onMessage(async data => {
		const request = taskRequestSchema.safeParse(data);
		if (!request.success) {
			const failure = fail('internal', 'task.invalidRequest', { detail: request.error.message });
			if (!failure.ok) port.postMessage({ error: failure.error, type: 'failed' });
			return;
		}
		const handler = handlers[request.data.kind];
		const result =
			handler === undefined
				? fail('internal', 'task.unknownKind', { detail: `No task of kind "${request.data.kind}"` })
				: await handler(request.data.input, progress => port.postMessage({ ...progress, type: 'progress' })).catch(error =>
						fail('internal', 'system.unexpected', { detail: error instanceof Error ? error.message : String(error) })
					);
		port.postMessage(result.ok ? { issues: result.value.issues, outputs: result.value.outputs, type: 'done' } : { error: result.error, type: 'failed' });
	});
};
