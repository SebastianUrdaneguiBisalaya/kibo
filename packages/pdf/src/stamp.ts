import { readFile, rm, writeFile } from 'node:fs/promises';
import { degrees, PDFDocument, type PDFFont, type PDFPage, rgb, StandardFonts } from '@cantoo/pdf-lib';
import { fail, ok, type Result } from '@kibo/core';
import type { NumberPosition, Watermark } from './contract';

type StampOptions = {
	input: string;
	/** Where the page number goes; null adds none. */
	numbers: NumberPosition | null;
	output: string;
	/** Null adds none. */
	watermark: Watermark | null;
};

const MARGIN = 24;
const NUMBER_SIZE = 11;

/** The page as the reader sees it: its visible size, and where a point of that view (from the bottom left) is on the page. */
const viewOf = (page: PDFPage) => {
	const { height, width, x, y } = page.getCropBox();
	const rotation = ((page.getRotation().angle % 360) + 360) % 360;
	const sideways = rotation === 90 || rotation === 270;
	const toPage = (u: number, v: number): [number, number] => {
		if (rotation === 90) return [width - v, u];
		if (rotation === 180) return [width - u, height - v];
		if (rotation === 270) return [v, height - u];
		return [u, v];
	};
	return {
		height: sideways ? width : height,
		rotation,
		toPage: (u: number, v: number) => {
			const [px, py] = toPage(u, v);
			return { x: x + px, y: y + py };
		},
		width: sideways ? height : width,
	};
};

type Text = {
	/** Angle the reader sees, counterclockwise. */
	angle: number;
	/** Centre of the text in the view. */
	at: [number, number];
	font: PDFFont;
	opacity: number;
	size: number;
	text: string;
};

const draw = (page: PDFPage, { angle, at: [u, v], font, opacity, size, text }: Text): void => {
	const view = viewOf(page);
	const radians = (angle * Math.PI) / 180;
	const halfWidth = font.widthOfTextAtSize(text, size) / 2;
	const halfHeight = font.heightAtSize(size, { descender: false }) / 2;
	// Text is placed by the start of its baseline, which is half a text back from its centre along both of its axes.
	const start = view.toPage(u - halfWidth * Math.cos(radians) + halfHeight * Math.sin(radians), v - halfWidth * Math.sin(radians) - halfHeight * Math.cos(radians));
	page.drawText(text, { ...start, color: rgb(0.2, 0.2, 0.2), font, opacity, rotate: degrees(angle + view.rotation), size });
};

const stampWatermark = (page: PDFPage, font: PDFFont, { opacity, position, text }: Watermark): void => {
	const { height, width } = viewOf(page);
	const diagonal = position === 'center';
	// The size at which the text covers most of the diagonal, or part of the width.
	const length = diagonal ? Math.hypot(width, height) * 0.7 : width * 0.6;
	const size = Math.min(length / font.widthOfTextAtSize(text, 1), diagonal ? 160 : 36);
	const v = position === 'center' ? height / 2 : position === 'top' ? height - MARGIN - size / 2 : MARGIN + size / 2;
	draw(page, { angle: diagonal ? (Math.atan2(height, width) * 180) / Math.PI : 0, at: [width / 2, v], font, opacity: opacity / 100, size, text });
};

const stampNumber = (page: PDFPage, font: PDFFont, position: NumberPosition, number: number): void => {
	const { height, width } = viewOf(page);
	const text = String(number);
	const half = font.widthOfTextAtSize(text, NUMBER_SIZE) / 2;
	const u = position === 'bottomCenter' ? width / 2 : width - MARGIN - half;
	const v = position === 'topRight' ? height - MARGIN : MARGIN;
	draw(page, { angle: 0, at: [u, v], font, opacity: 1, size: NUMBER_SIZE, text });
};

/**
 * Saves at `output` a copy of the PDF at `input` with a text watermark and/or page numbers on every page, upright as the
 * reader sees them even on rotated pages. A file that cannot be read as a PDF fails with `pdf.invalidFile`, and a
 * watermark with characters the built-in font lacks (it covers Western European ones) with `pdf.unsupportedText`.
 */
export const stampPdf = async ({ input, numbers, output, watermark }: StampOptions): Promise<Result<{ output: string }>> => {
	let document: PDFDocument;
	try {
		document = await PDFDocument.load(await readFile(input));
	} catch (error) {
		return fail('validation', 'pdf.invalidFile', { detail: error instanceof Error ? error.message : String(error), field: input });
	}
	try {
		const font = await document.embedFont(StandardFonts.HelveticaBold);
		// The library would draw `?` for a character the font lacks, so it is checked here.
		const drawable = new Set(font.getCharacterSet());
		const missing = [...(watermark?.text ?? '')].filter(character => !drawable.has(character.codePointAt(0) ?? 0));
		if (missing.length > 0) return fail('validation', 'pdf.unsupportedText', { detail: `The font cannot draw: ${missing.join('')}`, field: input });
		for (const [index, page] of document.getPages().entries()) {
			if (watermark !== null) stampWatermark(page, font, watermark);
			if (numbers !== null) stampNumber(page, font, numbers, index + 1);
		}
		await writeFile(output, await document.save());
		return ok({ output });
	} catch (error) {
		await rm(output, { force: true });
		return fail('internal', 'pdf.processingFailed', { detail: error instanceof Error ? error.message : String(error), field: input });
	}
};
