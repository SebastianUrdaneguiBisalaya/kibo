import { rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { fail, ok, type Result } from '@kibo/core';
import sharp from 'sharp';
import { optimizeSvg } from './svg';

export const IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif', '.svg'] as const;

// GIF has no quality, and the encoder only shrinks the file when the palette drops to 16 or 4 colours (any size from 17
// to 256 gives the same file), so the quality picks one of those three palettes.
const gifColours = (quality: number): number => (quality > 80 ? 256 : quality > 40 ? 16 : 4);

export type CompressedImage = { inputBytes: number; output: string; outputBytes: number };

/**
 * Compresses `input` (PNG, JPG, WebP, AVIF or GIF; an SVG is optimized instead, and `quality` does not apply) into `output`, keeping its format. When the result is not smaller than the original it is not
 * saved and the answer is the `image.notSmaller` issue. `quality` goes from 1 (smallest) to 100 (best). Sharp reads and
 * writes the files itself, streaming, so the image is never held by this process as a whole file. Metadata is dropped,
 * after applying the EXIF orientation so the picture still looks the same.
 */
export const compressImage = async ({ input, output, quality }: { input: string; output: string; quality: number }): Promise<Result<CompressedImage>> => {
	const extension = path.extname(input).toLowerCase();
	// SVG is text, not pixels: svgo optimizes it without rasterizing it.
	if (extension === '.svg') return optimizeSvg({ input, output });
	// An animated GIF keeps all its frames; the others are turned upright by their EXIF orientation.
	const animated = extension === '.gif';
	const image = animated ? sharp(input, { animated, failOn: 'error' }) : sharp(input, { failOn: 'error' }).rotate();
	try {
		if (extension === '.png') image.png({ compressionLevel: 9, effort: 7, palette: quality < 100, quality });
		else if (extension === '.jpg' || extension === '.jpeg') image.jpeg({ mozjpeg: true, quality });
		else if (extension === '.webp') image.webp({ effort: 5, quality });
		else if (extension === '.avif') image.avif({ effort: 4, quality });
		else if (extension === '.gif') image.gif({ colours: gifColours(quality), effort: 7 });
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
