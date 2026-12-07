import { availableParallelism } from 'node:os';
import path from 'node:path';
import { type Issue, parseWith } from '@kibo/core';
import { describeOutput, outputPath } from '@kibo/files';
import { mapLimit, type OutputFile, type TaskHandler } from '@kibo/tasks';
import { compressImage } from './compress';
import { COMPRESSED_SUFFIX, compressImagesInputSchema, convertImagesInputSchema, TARGET_FORMATS } from './contract';
import { convertImage } from './convert';

const NOT_SMALLER_KEY = 'image.notSmaller';

const concurrency = () => Math.min(4, Math.max(1, availableParallelism() - 1));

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
	await mapLimit(paths, concurrency(), async input => {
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

/** The format an image already has, or null when it cannot be written back as it is. */
const formatOf = (input: string) => {
	const extension = path.extname(input).slice(1).toLowerCase();
	return TARGET_FORMATS.find(format => format === (extension === 'jpeg' ? 'jpg' : extension)) ?? null;
};

/**
 * Converts and/or resizes several images, a few at a time, saving each next to its original (or in the chosen folder)
 * with the `-resized` suffix when a size was asked, else `-converted`. A file that fails is reported and the rest keep
 * going; the task fails only when nothing was saved.
 */
export const convertImagesTask: TaskHandler = async (rawInput, report) => {
	const parsed = parseWith(convertImagesInputSchema, rawInput);
	if (!parsed.ok) return parsed;
	const { format, maxSide, outputDir, paths } = parsed.value;

	const outputs: OutputFile[] = [];
	const issues: Issue[] = [];
	await mapLimit(paths, concurrency(), async input => {
		report({ file: input, state: 'working', step: null });
		const target = format === 'original' ? formatOf(input) : format;
		if (target === null) {
			issues.push({ detail: `Unsupported image format of "${input}"`, field: input, key: 'image.unsupportedFormat', params: {} });
			report({ file: input, state: 'failed', step: null });
			return;
		}
		const output = await outputPath({ extension: `.${target}`, input, outputDir: outputDir ?? undefined, suffix: maxSide === null ? '-converted' : '-resized' });
		const result = await convertImage({ format: target, input, maxSide, output });
		if (result.ok) outputs.push(await describeOutput([input], result.value.output));
		else issues.push(...result.error.issues);
		report({ file: input, state: result.ok ? 'done' : 'failed', step: null });
	});

	if (outputs.length === 0 && issues.length > 0) return { error: { code: 'internal', issues }, ok: false };
	return { ok: true, value: { issues, outputs } };
};
