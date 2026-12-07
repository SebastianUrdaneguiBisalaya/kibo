import { fail } from '@kibo/core';
import type { TaskEvent, TaskRequest, WorkerMessage } from './messages';

/** A process running one task. The adapter validates `WorkerMessage`s before passing them on. */
export type TaskWorker = {
	kill: () => void;
	onExit: (listener: () => void) => void;
	onMessage: (listener: (message: WorkerMessage) => void) => void;
	send: (request: TaskRequest) => void;
};

export type TaskRunnerOptions = {
	/** At most this many tasks run at the same time; the rest wait in order. */
	maxConcurrent: number;
	newId: () => string;
	onEvent: (event: TaskEvent) => void;
	/** Starts a worker process. */
	spawn: () => TaskWorker;
};

export type TaskRunner = {
	/** Stops a task, queued or running; false when it already ended. */
	cancel: (taskId: string) => boolean;
	/** Queues a task and returns its id; its progress and end arrive as events. */
	start: (request: TaskRequest) => string;
};

type Queued = { id: string; request: TaskRequest };

/** Each task runs in its own worker, so cancelling it is just stopping that process. */
export const createTaskRunner = ({ maxConcurrent, newId, onEvent, spawn }: TaskRunnerOptions): TaskRunner => {
	const queue: Queued[] = [];
	const running = new Map<string, TaskWorker>();

	const finish = (id: string, event: Omit<Extract<TaskEvent, { type: 'finished' }>, 'taskId' | 'type'>): void => {
		const worker = running.get(id);
		if (worker === undefined) return;
		running.delete(id);
		worker.kill();
		onEvent({ ...event, taskId: id, type: 'finished' });
		pump();
	};

	const run = ({ id, request }: Queued): void => {
		const worker = spawn();
		running.set(id, worker);
		worker.onMessage(message => {
			if (!running.has(id)) return;
			if (message.type === 'progress') onEvent({ file: message.file, state: message.state, step: message.step, taskId: id, type: 'progress' });
			else if (message.type === 'done') finish(id, { error: null, issues: message.issues, outputs: message.outputs, status: 'done' });
			else finish(id, { error: message.error, issues: [], outputs: [], status: 'failed' });
		});
		// Exiting before reporting a result means the worker crashed.
		worker.onExit(() => {
			const failure = fail('internal', 'task.workerCrashed', { detail: `The worker of task ${id} exited without a result` });
			finish(id, { error: failure.ok ? null : failure.error, issues: [], outputs: [], status: 'failed' });
		});
		worker.send(request);
	};

	const pump = (): void => {
		while (running.size < maxConcurrent) {
			const next = queue.shift();
			if (next === undefined) return;
			run(next);
		}
	};

	return {
		cancel: id => {
			const queuedIndex = queue.findIndex(task => task.id === id);
			if (queuedIndex !== -1) {
				queue.splice(queuedIndex, 1);
				onEvent({ error: null, issues: [], outputs: [], status: 'cancelled', taskId: id, type: 'finished' });
				return true;
			}
			if (!running.has(id)) return false;
			finish(id, { error: null, issues: [], outputs: [], status: 'cancelled' });
			return true;
		},
		start: request => {
			const id = newId();
			queue.push({ id, request });
			pump();
			return id;
		},
	};
};
