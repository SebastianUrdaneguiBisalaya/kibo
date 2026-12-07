import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PDFDocument, rgb } from '@cantoo/pdf-lib';
import sharp from 'sharp';
import { pdfToImagesTask } from './task';
import { writeEncryptedTestPdf, writeTestPdf } from './test-pdfs';
import { pdfToImages } from './to-images';

let dir = '';

beforeEach(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'kibo-pdf-pages-'));
});

afterEach(async () => {
	await rm(dir, { force: true, recursive: true });
});

/** The size of an image and the colour of its first pixel. */
const look = async (file: string) => {
	const { data, info } = await sharp(await readFile(file))
		.raw()
		.toBuffer({ resolveWithObject: true });
	return { colour: [...data.subarray(0, 3)], size: [info.width, info.height] };
};

const outputFor = (page: number) => Promise.resolve(path.join(dir, `page-${page}.png`));

describe('pdfToImages', () => {
	test('saves an image per page, in order, at the resolution and with its colours', async () => {
		const input = path.join(dir, 'colours.pdf');
		const document = await PDFDocument.create();
		// A red page and then a blue one: telling them apart also checks the channels are not swapped.
		for (const [width, colour] of [
			[72, rgb(1, 0, 0)],
			[144, rgb(0, 0, 1)],
		] as const) {
			document.addPage([width, 72]).drawRectangle({ color: colour, height: 72, width, x: 0, y: 0 });
		}
		await writeFile(input, await document.save());

		const result = await pdfToImages({ dpi: 144, format: 'png', input, outputFor });
		expect(result.ok && result.value.outputs).toEqual([await outputFor(1), await outputFor(2)]);
		expect(await look(await outputFor(1))).toEqual({ colour: [255, 0, 0], size: [144, 144] });
		expect(await look(await outputFor(2))).toEqual({ colour: [0, 0, 255], size: [288, 144] });
	});

	test('fails on a password protected or damaged PDF, names it and saves nothing', async () => {
		const locked = await writeEncryptedTestPdf(path.join(dir, 'locked.pdf'));
		const broken = path.join(dir, 'broken.pdf');
		await writeFile(broken, 'not a pdf');
		for (const input of [locked, broken]) {
			const result = await pdfToImages({ dpi: 96, format: 'png', input, outputFor });
			expect(result.ok || result.error.issues.map(issue => [issue.key, issue.field])).toEqual([['pdf.invalidFile', input]]);
		}
		expect((await readdir(dir)).sort()).toEqual(['broken.pdf', 'locked.pdf']);
	});
});

describe('pdfToImagesTask', () => {
	test('keeps going after a PDF that fails, and reports it', async () => {
		const broken = path.join(dir, 'broken.pdf');
		await writeFile(broken, 'not a pdf');
		const good = await writeTestPdf(path.join(dir, 'good.pdf'), [100]);
		const result = await pdfToImagesTask({ format: 'jpg', outputDir: null, paths: [broken, good], resolution: 'screen' }, () => undefined);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.value.outputs.map(output => path.basename(output.path))).toEqual(['good-page-1.jpg']);
		expect(result.value.issues.map(issue => [issue.key, issue.field])).toEqual([['pdf.invalidFile', broken]]);
	});
});
