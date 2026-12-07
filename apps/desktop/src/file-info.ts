import { fail, type JsonValue, parseResult, type Result } from '@kibo/core';
import { type FileInfo, fileInfoSchema, type Thumbnail, type ThumbnailsInput, thumbnailSchema } from '@kibo/files/contract';
import { utilityProcess } from 'electron';
import { z } from 'zod';
import type { InfoRequest } from './info-worker';

export type FileReader = {
	info: (paths: string[]) => Promise<Result<FileInfo[]>>;
	thumbnails: (input: ThumbnailsInput) => Promise<Result<Thumbnail[]>>;
};

/** Asks `info-worker.js` about files, each request in its own process. */
export const createFileReader = (modulePath: string): FileReader => {
	const ask = <T extends z.ZodType<JsonValue>>(request: InfoRequest, schema: T): Promise<Result<z.output<T>>> =>
		new Promise(resolve => {
			const child = utilityProcess.fork(modulePath, [], { serviceName: 'kibo-file-info' });
			child.once('message', data => {
				resolve(parseResult(schema, data));
				child.kill();
			});
			// Without an answer the worker crashed; after an answer this resolve does nothing.
			child.once('exit', () => resolve(fail('internal', 'system.unexpected', { detail: 'The file information worker exited without an answer' })));
			child.postMessage(request);
		});
	return {
		info: paths => ask({ paths, type: 'info' }, z.array(fileInfoSchema)),
		thumbnails: input => ask({ ...input, type: 'thumbnails' }, z.array(thumbnailSchema)),
	};
};
