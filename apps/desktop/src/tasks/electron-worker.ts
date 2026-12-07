import { type TaskWorker, workerMessageSchema } from '@kibo/tasks';
import { utilityProcess } from 'electron';
import { killChildren } from './process-tree';

/**
 * Starts `task-worker.js` in Electron `utilityProcess`es, so file work never blocks the window. Stopping a worker also
 * stops the programs it started; `killAll` does it for every live worker, for when the app quits.
 */
export const createElectronWorkers = (modulePath: string): { killAll: () => void; spawn: () => TaskWorker } => {
	const live = new Set<() => void>();
	return {
		killAll: () => {
			for (const kill of live) kill();
		},
		spawn: () => {
			const child = utilityProcess.fork(modulePath, [], { serviceName: 'kibo-task' });
			const kill = (): void => {
				if (child.pid !== undefined) killChildren(child.pid);
				child.kill();
			};
			live.add(kill);
			child.on('exit', () => live.delete(kill));
			return {
				kill,
				onExit: listener => void child.on('exit', listener),
				onMessage: listener =>
					void child.on('message', data => {
						const message = workerMessageSchema.safeParse(data);
						if (message.success) listener(message.data);
					}),
				send: request => void child.postMessage(request),
			};
		},
	};
};
