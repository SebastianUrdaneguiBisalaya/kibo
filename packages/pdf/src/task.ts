import { fail, parseWith } from '@kibo/core';
import { outputPath } from '@kibo/files';
import type { TaskHandler } from '@kibo/tasks';
import { MERGED_SUFFIX, mergePdfsInputSchema, SPLIT_SUFFIX, splitPdfInputSchema } from './contract';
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
	return { ok: true, value: { issues: [], outputs: [result.value.output] } };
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
	return { ok: true, value: { issues: [], outputs: result.value.outputs } };
};
