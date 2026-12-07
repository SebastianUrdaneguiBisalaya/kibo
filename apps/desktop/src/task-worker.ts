// Entry of the `utilityProcess` that runs one task (bundled to dist/task-worker.js).
import { runTaskWorker } from '@kibo/tasks';
import { handlers } from './tasks/handlers.js';

const port = process.parentPort;

runTaskWorker({
	handlers,
	port: {
		onMessage: listener => void port.on('message', ({ data }) => listener(data)),
		postMessage: message => void port.postMessage(message),
	},
});
