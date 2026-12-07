import { describe, expect, test } from 'bun:test';
import type { TaskEvent, WorkerMessage } from './messages';
import { createTaskRunner, type TaskWorker } from './runner';

type FakeWorker = TaskWorker & { killed: boolean; emit: (message: WorkerMessage) => void; exit: () => void };

const setup = (maxConcurrent: number) => {
	const workers: FakeWorker[] = [];
	const events: TaskEvent[] = [];
	let counter = 0;
	const runner = createTaskRunner({
		maxConcurrent,
		newId: () => `task-${++counter}`,
		onEvent: event => events.push(event),
		spawn: () => {
			let onMessage: (message: WorkerMessage) => void = () => undefined;
			let onExit: () => void = () => undefined;
			const worker: FakeWorker = {
				emit: message => onMessage(message),
				exit: () => onExit(),
				kill: () => {
					worker.killed = true;
				},
				killed: false,
				onExit: listener => {
					onExit = listener;
				},
				onMessage: listener => {
					onMessage = listener;
				},
				send: () => undefined,
			};
			workers.push(worker);
			return worker;
		},
	});
	return { events, runner, workers };
};

describe('createTaskRunner', () => {
	test('runs at most maxConcurrent tasks and starts the next one when one ends', () => {
		const { runner, workers } = setup(1);
		runner.start({ input: null, kind: 'a' });
		runner.start({ input: null, kind: 'b' });
		expect(workers).toHaveLength(1);
		workers[0]?.emit({ issues: [], outputs: [], type: 'done' });
		expect(workers).toHaveLength(2);
	});

	test('reports progress and the finished outputs', () => {
		const { events, runner, workers } = setup(2);
		const id = runner.start({ input: null, kind: 'a' });
		workers[0]?.emit({ file: '/in/a.jpg', state: 'working', step: { done: 1, total: 2 }, type: 'progress' });
		workers[0]?.emit({ issues: [], outputs: [{ inputBytes: 2, inputs: ['/in/a.jpg'], outputBytes: 1, path: '/out/a.jpg' }], type: 'done' });
		expect(events).toEqual([
			{ file: '/in/a.jpg', state: 'working', step: { done: 1, total: 2 }, taskId: id, type: 'progress' },
			{ error: null, issues: [], outputs: [{ inputBytes: 2, inputs: ['/in/a.jpg'], outputBytes: 1, path: '/out/a.jpg' }], status: 'done', taskId: id, type: 'finished' },
		]);
		expect(workers[0]?.killed).toBe(true);
	});

	test('cancels a running task by stopping its worker, once', () => {
		const { events, runner, workers } = setup(1);
		const id = runner.start({ input: null, kind: 'a' });
		expect(runner.cancel(id)).toBe(true);
		expect(workers[0]?.killed).toBe(true);
		expect(events).toEqual([{ error: null, issues: [], outputs: [], status: 'cancelled', taskId: id, type: 'finished' }]);
		expect(runner.cancel(id)).toBe(false);
	});

	test('cancels a queued task without ever starting a worker for it', () => {
		const { events, runner, workers } = setup(1);
		runner.start({ input: null, kind: 'a' });
		const queued = runner.start({ input: null, kind: 'b' });
		expect(runner.cancel(queued)).toBe(true);
		workers[0]?.emit({ issues: [], outputs: [], type: 'done' });
		expect(workers).toHaveLength(1);
		expect(events.some(event => event.type === 'finished' && event.taskId === queued && event.status === 'cancelled')).toBe(true);
	});

	test('reports a worker that exits without a result as failed', () => {
		const { events, runner, workers } = setup(1);
		const id = runner.start({ input: null, kind: 'a' });
		workers[0]?.exit();
		const finished = events.find(event => event.type === 'finished');
		expect(finished).toMatchObject({ status: 'failed', taskId: id });
		expect(finished?.type === 'finished' && finished.error?.issues[0]?.key).toBe('task.workerCrashed');
	});
});
