import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PDFDocument } from '@cantoo/pdf-lib';
import { compressPdfsInputSchema, mergePdfsInputSchema, splitPdfInputSchema } from './contract';
import { compressPdfsTask, mergePdfsTask, splitPdfTask } from './task';
import { writeImagePdf, writeTestPdf } from './test-pdfs';

let dir = '';

beforeEach(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'kibo-pdf-task-'));
});

afterEach(async () => {
	await rm(dir, { force: true, recursive: true });
});

describe('mergePdfsTask', () => {
	test('saves the result next to the first PDF with the -merged suffix and never overwrites', async () => {
		const first = await writeTestPdf(path.join(dir, 'a.pdf'), [100]);
		const second = await writeTestPdf(path.join(dir, 'b.pdf'), [200]);
		const run = () => mergePdfsTask({ outputDir: null, pages: [first, second].map(file => ({ page: 1, path: file })) }, () => undefined);

		const one = await run();
		expect(one.ok && one.value).toMatchObject({ outputs: [{ path: path.join(dir, 'a-merged.pdf') }] });
		const two = await run();
		expect(two.ok && two.value).toMatchObject({ outputs: [{ path: path.join(dir, 'a-merged-1.pdf') }] });

		const merged = await PDFDocument.load(await readFile(path.join(dir, 'a-merged.pdf')));
		expect(merged.getPages().map(page => page.getWidth())).toEqual([100, 200]);
	});
});

describe('task output sizes', () => {
	const sizeOf = async (file: string) => (await stat(file)).size;

	test('a merge lists every input and adds up their sizes', async () => {
		const paths = [await writeTestPdf(path.join(dir, 'a.pdf'), [100]), await writeTestPdf(path.join(dir, 'b.pdf'), [200, 210])];
		const result = await mergePdfsTask({ outputDir: null, pages: paths.map(file => ({ page: 1, path: file })) }, () => undefined);
		const merged = path.join(dir, 'a-merged.pdf');
		const inputBytes = (await Promise.all(paths.map(sizeOf))).reduce((total, size) => total + size, 0);
		expect(result.ok && result.value.outputs).toEqual([{ inputBytes, inputs: paths, outputBytes: await sizeOf(merged), path: merged }]);
	});

	test('a compression reports the sizes on disk', async () => {
		const input = await writeImagePdf(path.join(dir, 'big.pdf'));
		const result = await compressPdfsTask({ outputDir: null, paths: [input], quality: 50 }, () => undefined);
		const output = path.join(dir, 'big-compressed.pdf');
		expect(result.ok && result.value.outputs).toEqual([{ inputBytes: await sizeOf(input), inputs: [input], outputBytes: await sizeOf(output), path: output }]);
	});
});

describe('mergePdfsInputSchema', () => {
	test('needs at least one page, counted from 1', () => {
		const parse = (pages: { page: number; path: string }[]) => mergePdfsInputSchema.safeParse({ outputDir: null, pages }).success;
		expect(parse([])).toBe(false);
		expect(parse([{ page: 0, path: '/a.pdf' }])).toBe(false);
		expect(parse([{ page: 1, path: '/a.pdf' }])).toBe(true);
	});
});

describe('splitPdfTask', () => {
	test('saves the parts next to the original as -part-N and never overwrites', async () => {
		const input = await writeTestPdf(path.join(dir, 'doc.pdf'), [100, 110, 120]);
		const run = () =>
			splitPdfTask(
				{
					outputDir: null,
					path: input,
					ranges: [
						{ from: 1, to: 1 },
						{ from: 2, to: 3 },
					],
				},
				() => undefined
			);

		const one = await run();
		expect(one.ok && one.value).toMatchObject({ outputs: [{ path: path.join(dir, 'doc-part-1.pdf') }, { path: path.join(dir, 'doc-part-2.pdf') }] });
		const two = await run();
		expect(two.ok && two.value).toMatchObject({ outputs: [{ path: path.join(dir, 'doc-part-1-1.pdf') }, { path: path.join(dir, 'doc-part-2-1.pdf') }] });
	});
});

describe('splitPdfInputSchema', () => {
	test('needs at least one range and pages from 1', () => {
		const parse = (ranges: { from: number; to: number }[]) => splitPdfInputSchema.safeParse({ outputDir: null, path: '/a.pdf', ranges }).success;
		expect(parse([])).toBe(false);
		expect(parse([{ from: 0, to: 2 }])).toBe(false);
		expect(parse([{ from: 1, to: 2 }])).toBe(true);
	});
});

describe('compressPdfsTask', () => {
	const run = (paths: string[]) => compressPdfsTask({ outputDir: null, paths, quality: 50 }, () => undefined);

	test('saves -compressed next to the original, never overwrites, and keeps going when one file fails', async () => {
		const good = await writeImagePdf(path.join(dir, 'good.pdf'));
		const broken = path.join(dir, 'broken.pdf');
		await writeFile(broken, 'not a pdf');

		const one = await run([broken, good]);
		expect(one.ok).toBe(true);
		if (!one.ok) return;
		expect(one.value.outputs.map(output => output.path)).toEqual([path.join(dir, 'good-compressed.pdf')]);
		expect(one.value.issues.map(issue => [issue.key, issue.field])).toEqual([['pdf.invalidFile', broken]]);

		const two = await run([good]);
		expect(two.ok && two.value.outputs.map(output => output.path)).toEqual([path.join(dir, 'good-compressed-1.pdf')]);
	});

	test('a single PDF that cannot get smaller is not a failure: nothing is saved and pdf.notSmaller is reported', async () => {
		const text = await writeTestPdf(path.join(dir, 'text.pdf'), [100]);
		const result = await run([text]);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.value.outputs).toEqual([]);
		expect(result.value.issues.map(issue => [issue.key, issue.field])).toEqual([['pdf.notSmaller', text]]);
	});
});

describe('compressPdfsInputSchema', () => {
	test('needs at least one PDF and a quality from 1 to 100', () => {
		const parse = (paths: string[], quality: number) => compressPdfsInputSchema.safeParse({ outputDir: null, paths, quality }).success;
		expect(parse([], 50)).toBe(false);
		expect(parse(['/a.pdf'], 0)).toBe(false);
		expect(parse(['/a.pdf'], 101)).toBe(false);
		expect(parse(['/a.pdf'], 50)).toBe(true);
	});
});
