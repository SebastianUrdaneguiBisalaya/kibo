import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PDFDocument, rgb } from '@cantoo/pdf-lib';
import sharp from 'sharp';
import { writeEncryptedTestPdf } from './test-pdfs';
import { pdfThumbnails } from './thumbnails';

let dir = '';

beforeEach(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'kibo-pdf-thumb-'));
});

afterEach(async () => {
	await rm(dir, { force: true, recursive: true });
});

const decode = (dataUrl: string) =>
	sharp(Buffer.from(dataUrl.split(',')[1] ?? '', 'base64'))
		.raw()
		.toBuffer({ resolveWithObject: true });

describe('pdfThumbnails', () => {
	test('draws the asked pages with their colours, within the size, and skips pages that do not exist', async () => {
		const document = await PDFDocument.create();
		for (const color of [rgb(1, 0, 0), rgb(0, 0, 1)]) document.addPage([400, 200]).drawRectangle({ color, height: 200, width: 400, x: 0, y: 0 });
		const input = path.join(dir, 'in.pdf');
		await writeFile(input, await document.save());

		const result = await pdfThumbnails(input, [2, 5, 1], 240);

		expect(result.ok && result.value.map(thumbnail => thumbnail.page)).toEqual([2, 1]);
		if (!result.ok) return;
		const [blue, red] = await Promise.all(result.value.map(thumbnail => decode(thumbnail.dataUrl)));
		expect([blue?.info.width, blue?.info.height]).toEqual([240, 120]);
		// WebP is lossy, so the colour is compared by its dominant channel.
		expect(blue?.data[2]).toBeGreaterThan(200);
		expect(blue?.data[0]).toBeLessThan(60);
		expect(red?.data[0]).toBeGreaterThan(200);
		expect(red?.data[2]).toBeLessThan(60);
	});

	test('answers file.unreadable for a corrupt or password protected PDF', async () => {
		const broken = path.join(dir, 'broken.pdf');
		await writeFile(broken, 'not a pdf');
		for (const input of [broken, await writeEncryptedTestPdf(path.join(dir, 'locked.pdf'))]) {
			const result = await pdfThumbnails(input, [1], 240);
			expect(result.ok || result.error.issues[0]?.key).toBe('file.unreadable');
		}
	});
});
