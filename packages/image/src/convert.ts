import { rm } from 'node:fs/promises';
import { fail, ok, type Result } from '@kibo/core';
import sharp from 'sharp';
import type { TargetFormat } from './contract';

type ConvertOptions = {
	format: TargetFormat;
	input: string;
	/** Longest side of the result in pixels; null keeps the size. */
	maxSide: number | null;
	/** Its extension must be the one of `format`. */
	output: string;
};

/**
 * Saves `input` at `output` in the given format, shrunk so its longest side is at most `maxSide` (never enlarged).
 * Orientation is applied and metadata dropped. JPG has no transparency, so it goes on white. Only GIF and WebP keep an
 * animation; the others get the first frame.
 */
export const convertImage = async ({ format, input, maxSide, output }: ConvertOptions): Promise<Result<{ output: string }>> => {
	try {
		const image = sharp(input, { animated: format === 'webp' || format === 'gif', failOn: 'error' }).autoOrient();
		if (maxSide !== null) image.resize({ fit: 'inside', height: maxSide, width: maxSide, withoutEnlargement: true });
		if (format === 'jpg') image.flatten({ background: '#ffffff' }).jpeg({ quality: 90 });
		else if (format === 'png') image.png();
		else if (format === 'webp') image.webp({ quality: 90 });
		else if (format === 'avif') image.avif({ quality: 65 });
		else image.gif();
		await image.toFile(output);
		return ok({ output });
	} catch (error) {
		await rm(output, { force: true });
		return fail('internal', 'image.processingFailed', { detail: error instanceof Error ? error.message : String(error), field: input });
	}
};
