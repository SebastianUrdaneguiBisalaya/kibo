import { describe, expect, test } from 'bun:test';
import { fail, type JsonValue, ok } from '@kibo/core';
import type { WorkerMessage } from './messages';
import { runTaskWorker, type TaskHandler } from './worker';

const run = async (handlers: Record<string, TaskHandler>, request: JsonValue): Promise<WorkerMessage[]> => {
	const messages: WorkerMessage[] = [];
	let receive: (data: JsonValue) => void | Promise<void> = () => undefined;
	runTaskWorker({
		handlers,
		port: {
			onMessage: listener => {
				receive = listener;
			},
			postMessage: message => void messages.push(message),
		},
	});
	await receive(request);
	return messages;
};

describe('runTaskWorker', () => {
	test('runs the handler of the requested kind and reports its progress and outputs', async () => {
		const handler: TaskHandler = (_input, report) => {
			report({ file: '/in/a.jpg', state: 'done', step: null });
			return Promise.resolve(ok({ issues: [], outputs: [{ inputBytes: 2, inputs: ['/in/a.jpg'], outputBytes: 1, path: '/out/a.jpg' }] }));
		};
		expect(await run({ compress: handler }, { input: null, kind: 'compress' })).toEqual([
			{ file: '/in/a.jpg', state: 'done', step: null, type: 'progress' },
			{ issues: [], outputs: [{ inputBytes: 2, inputs: ['/in/a.jpg'], outputBytes: 1, path: '/out/a.jpg' }], type: 'done' },
		]);
	});

	test('reports a failed result of the handler', async () => {
		const handler: TaskHandler = () => Promise.resolve(fail('validation', 'x.y', { detail: 'bad' }));
		const [message] = await run({ compress: handler }, { input: null, kind: 'compress' });
		expect(message).toMatchObject({ error: { code: 'validation' }, type: 'failed' });
	});

	test('reports an unknown task kind as failed', async () => {
		const [message] = await run({}, { input: null, kind: 'nope' });
		expect(message?.type === 'failed' && message.error.issues[0]?.key).toBe('task.unknownKind');
	});

	test('reports a handler that throws as failed instead of crashing', async () => {
		const handler: TaskHandler = () => Promise.reject(new Error('boom'));
		const [message] = await run({ compress: handler }, { input: null, kind: 'compress' });
		expect(message?.type === 'failed' && message.error.issues[0]?.detail).toBe('boom');
	});
});
