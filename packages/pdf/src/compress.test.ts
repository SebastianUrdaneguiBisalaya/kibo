import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PDFDocument } from '@cantoo/pdf-lib';
import { compressPdf } from './compress';
import { writeImagePdf, writeTestPdf } from './test-pdfs';

let dir = '';

beforeEach(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'kibo-pdf-compress-'));
});

afterEach(async () => {
	await rm(dir, { force: true, recursive: true });
});

describe('compressPdf', () => {
	test('shrinks a PDF with large images, keeps its pages, and a lower quality gives a smaller file', async () => {
		const input = await writeImagePdf(path.join(dir, 'in.pdf'), 2);
		const high = await compressPdf({ input, output: path.join(dir, 'high.pdf'), quality: 90 });
		const low = await compressPdf({ input, output: path.join(dir, 'low.pdf'), quality: 20 });
		expect(high.ok && low.ok).toBe(true);
		if (!high.ok || !low.ok) return;
		expect(high.value.outputBytes).toBeLessThan((await stat(input)).size);
		expect(low.value.outputBytes).toBeLessThan(high.value.outputBytes);
		expect((await PDFDocument.load(await readFile(low.value.output))).getPageCount()).toBe(2);
	});

	test('answers pdf.notSmaller for a PDF without images and pdf.invalidFile for a corrupt one, saving nothing', async () => {
		const text = await writeTestPdf(path.join(dir, 'text.pdf'), [100]);
		const broken = path.join(dir, 'broken.pdf');
		await writeFile(broken, 'not a pdf');
		const notSmaller = await compressPdf({ input: text, output: path.join(dir, 'a.pdf'), quality: 50 });
		const invalid = await compressPdf({ input: broken, output: path.join(dir, 'b.pdf'), quality: 50 });
		expect(notSmaller.ok || notSmaller.error.issues.map(issue => [issue.key, issue.field])).toEqual([['pdf.notSmaller', text]]);
		expect(invalid.ok || invalid.error.issues.map(issue => [issue.key, issue.field])).toEqual([['pdf.invalidFile', broken]]);
		expect((await readdir(dir)).sort()).toEqual(['broken.pdf', 'text.pdf']);
	});
});
