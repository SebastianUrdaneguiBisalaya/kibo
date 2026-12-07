import { fail, ok, type Result } from '@kibo/core';
import sharp from 'sharp';

/**
 * A small WebP data URL of the image at `input`, upright, with its longest side at most `size` pixels. An animated
 * image shows its first frame. Fails with `file.unreadable`.
 */
export const imageThumbnail = async (input: string, size: number): Promise<Result<string>> => {
	try {
		const webp = await sharp(input).rotate().resize({ fit: 'inside', height: size, width: size, withoutEnlargement: true }).webp({ quality: 70 }).toBuffer();
		return ok(`data:image/webp;base64,${webp.toString('base64')}`);
	} catch (error) {
		return fail('validation', 'file.unreadable', { detail: error instanceof Error ? error.message : String(error), field: input });
	}
};
