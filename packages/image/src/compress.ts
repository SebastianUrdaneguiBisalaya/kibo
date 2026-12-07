import { rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { fail, ok, type Result } from '@kibo/core';
import sharp from 'sharp';

export const IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'] as const;

export type CompressedImage = { inputBytes: number; output: string; outputBytes: number };

/**
 * Compresses `input` into `output`, keeping its format. When the result is not smaller than the original it is not
 * saved and the answer is the `image.notSmaller` issue. `quality` goes from 1 (smallest) to 100 (best). Sharp reads and
 * writes the files itself, streaming, so the image is never held by this process as a whole file. Metadata is dropped,
 * after applying the EXIF orientation so the picture still looks the same.
 */
export const compressImage = async ({ input, output, quality }: { input: string; output: string; quality: number }): Promise<Result<CompressedImage>> => {
	const extension = path.extname(input).toLowerCase();
	const image = sharp(input, { failOn: 'error' }).rotate();
	try {
		if (extension === '.png') image.png({ compressionLevel: 9, effort: 7, palette: quality < 100, quality });
		else if (extension === '.jpg' || extension === '.jpeg') image.jpeg({ mozjpeg: true, quality });
		else if (extension === '.webp') image.webp({ effort: 5, quality });
		else return fail('validation', 'image.unsupportedFormat', { detail: `Unsupported image format "${extension}"`, field: input });

		const info = await image.toFile(output);
		const inputBytes = (await stat(input)).size;
		// An image that did not get smaller is not worth saving: the result is dropped and the user is told.
		if (info.size >= inputBytes) {
			await rm(output, { force: true });
			return fail('validation', 'image.notSmaller', {
				detail: `Compressing "${input}" gave ${info.size} bytes, not less than ${inputBytes}`,
				field: input,
				params: { inputBytes, outputBytes: info.size },
			});
		}
		return ok({ inputBytes, output, outputBytes: info.size });
	} catch (error) {
		return fail('internal', 'image.processingFailed', { detail: error instanceof Error ? error.message : String(error), field: input });
	}
};
