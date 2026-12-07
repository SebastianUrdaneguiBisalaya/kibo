import { fail, type Issue, parseWith } from '@kibo/core';
import { describeOutput, outputPath } from '@kibo/files';
import type { OutputFile, TaskHandler } from '@kibo/tasks';
import { compressPdf } from './compress';
import { COMPRESSED_SUFFIX, compressPdfsInputSchema, MERGED_SUFFIX, mergePdfsInputSchema, SPLIT_SUFFIX, splitPdfInputSchema } from './contract';
import { mergePdfs } from './merge';
import { type SplitPart, splitPdf } from './split';

/**
 * Merges the PDFs in the given order into one file, saved next to the first PDF (or in the chosen folder) with the
 * `-merged` suffix. Never overwrites an existing file.
 */
export const mergePdfsTask: TaskHandler = async (rawInput, report) => {
	const parsed = parseWith(mergePdfsInputSchema, rawInput);
	if (!parsed.ok) return parsed;
	const { outputDir, paths } = parsed.value;
	const [first] = paths;
	if (first === undefined) return fail('validation', 'pdf.invalidFile', { detail: 'No PDF to merge' });

	const output = await outputPath({ input: first, outputDir: outputDir ?? undefined, suffix: MERGED_SUFFIX });
	const result = await mergePdfs({ inputs: paths, output });
	if (!result.ok) return result;
	report(1, 1);
	return { ok: true, value: { issues: [], outputs: [await describeOutput(paths, result.value.output)] } };
};

/**
 * Splits a PDF into one file per page range, saved next to the original (or in the chosen folder) as
 * `<name>-part-1.pdf`, `<name>-part-2.pdf`... in the order of the ranges. Never overwrites an existing file.
 */
export const splitPdfTask: TaskHandler = async (rawInput, report) => {
	const parsed = parseWith(splitPdfInputSchema, rawInput);
	if (!parsed.ok) return parsed;
	const { outputDir, path: input, ranges } = parsed.value;

	const parts: SplitPart[] = [];
	for (const [index, range] of ranges.entries()) {
		parts.push({ ...range, output: await outputPath({ input, outputDir: outputDir ?? undefined, suffix: `${SPLIT_SUFFIX}-${index + 1}` }) });
	}
	const result = await splitPdf({ input, parts });
	if (!result.ok) return result;
	report(1, 1);
	return { ok: true, value: { issues: [], outputs: await Promise.all(result.value.outputs.map(output => describeOutput([input], output))) } };
};

const NOT_SMALLER_KEY = 'pdf.notSmaller';

/**
 * Compresses several PDFs, one at a time (each is held in memory), saving each next to its original (or in the chosen
 * folder) with the `-compressed` suffix. A file that fails, or that does not get smaller, is reported and the rest keep
 * going; the task fails only when nothing was saved and something went wrong.
 */
export const compressPdfsTask: TaskHandler = async (rawInput, report) => {
	const parsed = parseWith(compressPdfsInputSchema, rawInput);
	if (!parsed.ok) return parsed;
	const { outputDir, paths, quality } = parsed.value;

	const outputs: OutputFile[] = [];
	const issues: Issue[] = [];
	for (const [index, input] of paths.entries()) {
		const output = await outputPath({ input, outputDir: outputDir ?? undefined, suffix: COMPRESSED_SUFFIX });
		const result = await compressPdf({ input, output, quality });
		if (result.ok) outputs.push(await describeOutput([input], result.value.output));
		else issues.push(...result.error.issues);
		report(index + 1, paths.length);
	}

	if (outputs.length === 0 && issues.some(issue => issue.key !== NOT_SMALLER_KEY)) return { error: { code: 'internal', issues }, ok: false };
	return { ok: true, value: { issues, outputs } };
};
