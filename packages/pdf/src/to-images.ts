import { readFile, rm } from 'node:fs/promises';
import { PDFiumLibrary } from '@hyzyla/pdfium';
import { fail, ok, type Result } from '@kibo/core';
import sharp from 'sharp';
import type { PageImageFormat } from './contract';

type ToImagesOptions = {
	/** Pixels per inch of the page. */
	dpi: number;
	format: PageImageFormat;
	input: string;
	/** Called with the pages saved so far. */
	onPage?: (done: number, total: number) => void;
	/** Where to save the image of a page (1-based). */
	outputFor: (page: number) => Promise<string>;
};

/** A page is never drawn longer than this, so a huge one does not use up the memory. */
const MAX_SIDE = 10_000;

/**
 * Saves every page of the PDF at `input` as an image on a white background, one page in memory at a time. Returns the
 * saved paths in page order. A file that cannot be opened (corrupt or password protected) fails with `pdf.invalidFile`;
 * a failure half way removes what was saved.
 */
export const pdfToImages = async ({ dpi, format, input, onPage, outputFor }: ToImagesOptions): Promise<Result<{ outputs: string[] }>> => {
	const library = await PDFiumLibrary.init();
	const outputs: string[] = [];
	try {
		const document = await library.loadDocument(await readFile(input)).catch((error: Error) => error);
		if (document instanceof Error) return fail('validation', 'pdf.invalidFile', { detail: document.message, field: input });
		try {
			const total = document.getPageCount();
			for (let number = 1; number <= total; number++) {
				const page = document.getPage(number - 1);
				const { originalHeight, originalWidth } = page.getOriginalSize();
				const bitmap = await page.render({ render: 'bitmap', scale: Math.min(dpi / 72, MAX_SIDE / Math.max(originalWidth, originalHeight)) });
				page.close();
				const image = sharp(bitmap.data, { raw: { channels: 4, height: bitmap.height, width: bitmap.width } })
					.flatten({ background: '#ffffff' })
					.withMetadata({ density: dpi });
				const output = await outputFor(number);
				outputs.push(output);
				await (format === 'jpg' ? image.jpeg({ quality: 90 }) : image.png()).toFile(output);
				onPage?.(number, total);
			}
			return ok({ outputs });
		} finally {
			document.destroy();
		}
	} catch (error) {
		await Promise.all(outputs.map(output => rm(output, { force: true })));
		return fail('internal', 'pdf.processingFailed', { detail: error instanceof Error ? error.message : String(error), field: input });
	} finally {
		library.destroy();
	}
};
