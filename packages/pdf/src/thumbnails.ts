// A separate entry point (`@kibo/pdf/thumbnails`), so only the process that draws thumbnails loads PDFium.
import { readFile } from 'node:fs/promises';
import { PDFiumLibrary } from '@hyzyla/pdfium';
import { fail, ok, type Result } from '@kibo/core';
import sharp from 'sharp';

/**
 * Draws the given pages (1-based) of the PDF at `input` as small WebP data URLs whose longest side is `size` pixels.
 * Pages past the end are skipped. A PDF that cannot be opened (corrupt or password protected) fails with
 * `file.unreadable`.
 */
export const pdfThumbnails = async (input: string, pages: number[], size: number): Promise<Result<{ dataUrl: string; page: number }[]>> => {
	const library = await PDFiumLibrary.init();
	try {
		const document = await library.loadDocument(await readFile(input));
		try {
			const thumbnails: { dataUrl: string; page: number }[] = [];
			const count = document.getPageCount();
			for (const number of pages) {
				if (number > count) continue;
				const page = document.getPage(number - 1);
				const { originalHeight, originalWidth } = page.getOriginalSize();
				const bitmap = await page.render({ render: 'bitmap', scale: size / Math.max(originalWidth, originalHeight) });
				const webp = await sharp(bitmap.data, { raw: { channels: 4, height: bitmap.height, width: bitmap.width } })
					.flatten({ background: '#ffffff' })
					.webp({ quality: 70 })
					.toBuffer();
				thumbnails.push({ dataUrl: `data:image/webp;base64,${webp.toString('base64')}`, page: number });
				page.close();
			}
			return ok(thumbnails);
		} finally {
			document.destroy();
		}
	} catch (error) {
		return fail('validation', 'file.unreadable', { detail: error instanceof Error ? error.message : String(error), field: input });
	} finally {
		library.destroy();
	}
};
