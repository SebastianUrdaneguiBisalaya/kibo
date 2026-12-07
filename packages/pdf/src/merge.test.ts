import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PDFDocument } from '@cantoo/pdf-lib';
import { mergePdfs } from './merge';
import { writeEncryptedTestPdf, writeTestPdf } from './test-pdfs';

let dir = '';

beforeEach(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'kibo-pdf-merge-'));
});

afterEach(async () => {
	await rm(dir, { force: true, recursive: true });
});

/** The first `count` pages of a file, in order. */
const pagesOf = (file: string, count: number) => Array.from({ length: count }, (_, index) => ({ page: index + 1, path: file }));

describe('mergePdfs', () => {
	test('joins the PDFs in the given order', async () => {
		const first = await writeTestPdf(path.join(dir, 'a.pdf'), [100, 110]);
		const second = await writeTestPdf(path.join(dir, 'b.pdf'), [200, 210, 220]);
		const output = path.join(dir, 'out.pdf');
		const result = await mergePdfs({ output, pages: [...pagesOf(second, 3), ...pagesOf(first, 2)] });
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.value.pages).toBe(5);
		const merged = await PDFDocument.load(await readFile(output));
		expect(merged.getPages().map(page => page.getWidth())).toEqual([200, 210, 220, 100, 110]);
	});

	test('fails on a file that is not a PDF, names it and saves nothing', async () => {
		const good = await writeTestPdf(path.join(dir, 'good.pdf'), [100]);
		const broken = path.join(dir, 'broken.pdf');
		await writeFile(broken, 'not a pdf');
		const output = path.join(dir, 'out.pdf');
		const result = await mergePdfs({ output, pages: [...pagesOf(good, 1), ...pagesOf(broken, 1)] });
		expect(result.ok).toBe(false);
		if (result.ok) return;
		expect(result.error.issues.map(issue => [issue.key, issue.field])).toEqual([['pdf.invalidFile', broken]]);
		expect((await readdir(dir)).sort()).toEqual(['broken.pdf', 'good.pdf']);
	});

	test('fails on a password protected PDF, names it and saves nothing', async () => {
		const good = await writeTestPdf(path.join(dir, 'good.pdf'), [100]);
		const locked = await writeEncryptedTestPdf(path.join(dir, 'locked.pdf'));
		const result = await mergePdfs({ output: path.join(dir, 'out.pdf'), pages: [...pagesOf(good, 1), ...pagesOf(locked, 1)] });
		expect(result.ok).toBe(false);
		if (result.ok) return;
		expect(result.error.issues.map(issue => [issue.key, issue.field])).toEqual([['pdf.invalidFile', locked]]);
		expect((await readdir(dir)).sort()).toEqual(['good.pdf', 'locked.pdf']);
	});

	test('interleaves pages of two files, repeating one', async () => {
		const first = await writeTestPdf(path.join(dir, 'a.pdf'), [100, 110]);
		const second = await writeTestPdf(path.join(dir, 'b.pdf'), [200]);
		const output = path.join(dir, 'out.pdf');
		const pages = [
			{ page: 2, path: first },
			{ page: 1, path: second },
			{ page: 1, path: first },
			{ page: 2, path: first },
		];
		const result = await mergePdfs({ output, pages });
		expect(result.ok && result.value.pages).toBe(4);
		const merged = await PDFDocument.load(await readFile(output));
		expect(merged.getPages().map(page => page.getWidth())).toEqual([110, 200, 100, 110]);
	});

	test('fails on a page that does not exist, names the file and saves nothing', async () => {
		const input = await writeTestPdf(path.join(dir, 'a.pdf'), [100]);
		const result = await mergePdfs({
			output: path.join(dir, 'out.pdf'),
			pages: [
				{ page: 1, path: input },
				{ page: 2, path: input },
			],
		});
		expect(result.ok || result.error.issues.map(issue => [issue.key, issue.field])).toEqual([['pdf.invalidPage', input]]);
		expect(await readdir(dir)).toEqual(['a.pdf']);
	});
});
