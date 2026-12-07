import { stat } from 'node:fs/promises';
import path from 'node:path';
import { fail, ok, type Result } from '@kibo/core';
import type { FileInfo } from './contract';

/**
 * Returns the name, size and, for PDFs, page count of each file, in the given order. `countPages` reads a PDF and
 * answers null when it cannot. Fails with `file.unreadable` when a file is gone.
 */
export const describeFiles = async (paths: string[], countPages: (pdf: string) => Promise<number | null>): Promise<Result<FileInfo[]>> => {
	const files: FileInfo[] = [];
	// One at a time: counting the pages of a PDF holds it in memory.
	for (const file of paths) {
		try {
			const { size } = await stat(file);
			const pages = path.extname(file).toLowerCase() === '.pdf' ? await countPages(file) : null;
			files.push({ bytes: size, name: path.basename(file), pages, path: file });
		} catch (error) {
			return fail('validation', 'file.unreadable', { detail: error instanceof Error ? error.message : String(error), field: file });
		}
	}
	return ok(files);
};
