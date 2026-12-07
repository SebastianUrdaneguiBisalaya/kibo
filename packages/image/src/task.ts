import { availableParallelism } from 'node:os';
import { type Issue, parseWith } from '@kibo/core';
import { outputPath } from '@kibo/files';
import { mapLimit, type TaskHandler } from '@kibo/tasks';
import { z } from 'zod';
import { compressImage } from './compress';

/** The kind the main process passes to the task runner, and the key of the handler in the worker. */
export const IMAGE_COMPRESS_KIND = 'image.compress';

export const COMPRESSED_SUFFIX = '-compressed';

const NOT_SMALLER_KEY = 'image.notSmaller';

export const compressImagesInputSchema = z.object({
	/** Folder to save in; null saves each result next to its original. */
	outputDir: z.string().nullable(),
	paths: z.array(z.string()).min(1),
	quality: z.int().min(1).max(100),
});
export type CompressImagesInput = z.output<typeof compressImagesInputSchema>;

/**
 * Compresses several images, a few at a time, saving each next to its original (or in the chosen folder) with the
 * `-compressed` suffix. A file that fails, or that does not get smaller, is reported and the rest keep going; the task
 * fails only when nothing was saved and something went wrong.
 */
export const compressImagesTask: TaskHandler = async (rawInput, report) => {
	const parsed = parseWith(compressImagesInputSchema, rawInput);
	if (!parsed.ok) return parsed;
	const { outputDir, paths, quality } = parsed.value;

	const outputs: string[] = [];
	const issues: Issue[] = [];
	let done = 0;
	await mapLimit(paths, Math.min(4, Math.max(1, availableParallelism() - 1)), async input => {
		const output = await outputPath({ input, outputDir: outputDir ?? undefined, suffix: COMPRESSED_SUFFIX });
		const result = await compressImage({ input, output, quality });
		if (result.ok) outputs.push(result.value.output);
		else issues.push(...result.error.issues);
		report(++done, paths.length);
	});

	// Files that did not get smaller are only reported; the task fails when nothing was saved and something went wrong.
	if (outputs.length === 0 && issues.some(issue => issue.key !== NOT_SMALLER_KEY)) return { error: { code: 'internal', issues }, ok: false };
	return { ok: true, value: { issues, outputs } };
};
