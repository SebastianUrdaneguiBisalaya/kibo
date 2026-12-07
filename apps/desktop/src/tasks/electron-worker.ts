import { type TaskWorker, workerMessageSchema } from '@kibo/tasks';
import { utilityProcess } from 'electron';

/** Starts `task-worker.js` in an Electron `utilityProcess`, so file work never blocks the window. */
export const spawnElectronWorker = (modulePath: string) => (): TaskWorker => {
	const child = utilityProcess.fork(modulePath, [], { serviceName: 'kibo-task' });
	return {
		kill: () => void child.kill(),
		onExit: listener => void child.on('exit', listener),
		onMessage: listener =>
			void child.on('message', data => {
				const message = workerMessageSchema.safeParse(data);
				if (message.success) listener(message.data);
			}),
		send: request => void child.postMessage(request),
	};
};
