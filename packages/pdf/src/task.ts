import { fail, parseWith } from '@kibo/core';
import { outputPath } from '@kibo/files';
import type { TaskHandler } from '@kibo/tasks';
import { MERGED_SUFFIX, mergePdfsInputSchema } from './contract';
import { mergePdfs } from './merge';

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
