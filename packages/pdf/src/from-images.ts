import { readFile, rm, writeFile } from 'node:fs/promises';
import { PDFDocument, type PDFImage } from '@cantoo/pdf-lib';
import { fail, ok, type Result } from '@kibo/core';
import sharp from 'sharp';

export type PdfFromImages = { output: string; pages: number };

type FromImagesOptions = {
	/** Called as each image starts and ends. */
	onInput?: (input: string, state: 'working' | 'done' | 'failed') => void;
	output: string;
	/** One page per image, in this order. */
	paths: string[];
};

/** A screen pixel (1/96 inch) in PDF points (1/72 inch). */
const POINTS_PER_PIXEL = 0.75;
/** The longest side a PDF page may have. */
const MAX_PAGE_SIDE = 14_400;

/**
 * Puts one image into the document. A PDF only holds JPEG and PNG: an upright colour JPEG goes in untouched, and
 * anything else is turned upright and encoded again, as PNG when it has transparency and as JPEG otherwise.
 */
const embed = async (document: PDFDocument, input: string): Promise<PDFImage> => {
	const bytes = await readFile(input);
	const { format, hasAlpha, orientation, space } = await sharp(bytes).metadata();
	if (format === 'jpeg' && space === 'srgb' && (orientation ?? 1) === 1) return document.embedJpg(bytes);
	const upright = sharp(bytes, { failOn: 'error' }).autoOrient();
	return hasAlpha ? document.embedPng(await upright.png().toBuffer()) : document.embedJpg(await upright.jpeg({ quality: 90 }).toBuffer());
};

/**
 * Builds one PDF at `output` with a page per image, each page the size of its image. An animated image gives its first
 * frame. An image that cannot be read fails with the `image.invalidFile` issue for that file and nothing is saved.
 */
export const pdfFromImages = async ({ onInput, output, paths }: FromImagesOptions): Promise<Result<PdfFromImages>> => {
	const document = await PDFDocument.create();
	for (const input of paths) {
		onInput?.(input, 'working');
		try {
			const image = await embed(document, input);
			const scale = Math.min(POINTS_PER_PIXEL, MAX_PAGE_SIDE / Math.max(image.width, image.height));
			const { height, width } = image.scale(scale);
			document.addPage([width, height]).drawImage(image, { height, width, x: 0, y: 0 });
			onInput?.(input, 'done');
		} catch (error) {
			onInput?.(input, 'failed');
			return fail('validation', 'image.invalidFile', { detail: error instanceof Error ? error.message : String(error), field: input });
		}
	}
	try {
		await writeFile(output, await document.save());
		return ok({ output, pages: document.getPageCount() });
	} catch (error) {
		await rm(output, { force: true });
		return fail('internal', 'pdf.processingFailed', { detail: error instanceof Error ? error.message : String(error), field: output });
	}
};
