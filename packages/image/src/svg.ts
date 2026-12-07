import { readFile, rm, stat, writeFile } from 'node:fs/promises';
import { fail, ok, type Result } from '@kibo/core';
import { optimize } from 'svgo';

export type OptimizedSvg = { inputBytes: number; output: string; outputBytes: number };

/**
 * Optimizes the SVG at `input` into `output` with svgo (lossless: it removes what does not change how the drawing looks).
 * An SVG is text, so it is read whole. When the result is not smaller it is not saved and the answer is the
 * `image.notSmaller` issue.
 */
export const optimizeSvg = async ({ input, output }: { input: string; output: string }): Promise<Result<OptimizedSvg>> => {
	try {
		const { data } = optimize(await readFile(input, 'utf8'), { multipass: true, path: input });
		const inputBytes = (await stat(input)).size;
		const outputBytes = Buffer.byteLength(data);
		if (outputBytes >= inputBytes) {
			return fail('validation', 'image.notSmaller', {
				detail: `Optimizing "${input}" gave ${outputBytes} bytes, not less than ${inputBytes}`,
				field: input,
				params: { inputBytes, outputBytes },
			});
		}
		await writeFile(output, data);
		return ok({ inputBytes, output, outputBytes });
	} catch (error) {
		await rm(output, { force: true });
		return fail('internal', 'image.processingFailed', { detail: error instanceof Error ? error.message : String(error), field: input });
	}
};
