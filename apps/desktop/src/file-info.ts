import { fail, parseResult, type Result } from '@kibo/core';
import { type FileInfo, fileInfoSchema } from '@kibo/files/contract';
import { utilityProcess } from 'electron';
import { z } from 'zod';

/** Asks `info-worker.js` about the files, in its own process. */
export const createFileInfoReader =
	(modulePath: string) =>
	(paths: string[]): Promise<Result<FileInfo[]>> =>
		new Promise(resolve => {
			const child = utilityProcess.fork(modulePath, [], { serviceName: 'kibo-file-info' });
			child.once('message', data => {
				resolve(parseResult(z.array(fileInfoSchema), data));
				child.kill();
			});
			// Without an answer the worker crashed; after an answer this resolve does nothing.
			child.once('exit', () => resolve(fail('internal', 'system.unexpected', { detail: 'The file information worker exited without an answer' })));
			child.postMessage(paths);
		});
