import { availableParallelism } from 'node:os';
import { type Issue, parseWith } from '@kibo/core';
import { describeOutput, outputPath } from '@kibo/files';
import { mapLimit, type OutputFile, type TaskHandler } from '@kibo/tasks';
import { compressImage } from './compress';
import { COMPRESSED_SUFFIX, compressImagesInputSchema } from './contract';

const NOT_SMALLER_KEY = 'image.notSmaller';

/**
 * Compresses several images, a few at a time, saving each next to its original (or in the chosen folder) with the
 * `-compressed` suffix. A file that fails, or that does not get smaller, is reported and the rest keep going; the task
 * fails only when nothing was saved and something went wrong.
 */
export const compressImagesTask: TaskHandler = async (rawInput, report) => {
	const parsed = parseWith(compressImagesInputSchema, rawInput);
	if (!parsed.ok) return parsed;
	const { outputDir, paths, quality } = parsed.value;

	const outputs: OutputFile[] = [];
	const issues: Issue[] = [];
	await mapLimit(paths, Math.min(4, Math.max(1, availableParallelism() - 1)), async input => {
		report({ file: input, state: 'working', step: null });
		const output = await outputPath({ input, outputDir: outputDir ?? undefined, suffix: COMPRESSED_SUFFIX });
		const result = await compressImage({ input, output, quality });
		if (result.ok) outputs.push(await describeOutput([input], result.value.output));
		else issues.push(...result.error.issues);
		// Not getting smaller is not a failure of the file.
		report({ file: input, state: result.ok || result.error.issues.every(issue => issue.key === NOT_SMALLER_KEY) ? 'done' : 'failed', step: null });
	});

	// Files that did not get smaller are only reported; the task fails when nothing was saved and something went wrong.
	if (outputs.length === 0 && issues.some(issue => issue.key !== NOT_SMALLER_KEY)) return { error: { code: 'internal', issues }, ok: false };
	return { ok: true, value: { issues, outputs } };
};
