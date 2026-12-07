import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PDFDocument } from '@cantoo/pdf-lib';
import { mergePdfsInputSchema, splitPdfInputSchema } from './contract';
import { mergePdfsTask, splitPdfTask } from './task';
import { writeTestPdf } from './test-pdfs';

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
		const run = () => mergePdfsTask({ outputDir: null, paths: [first, second] }, () => undefined);

		const one = await run();
		expect(one.ok && one.value).toMatchObject({ outputs: [path.join(dir, 'a-merged.pdf')] });
		const two = await run();
		expect(two.ok && two.value).toMatchObject({ outputs: [path.join(dir, 'a-merged-1.pdf')] });

		const merged = await PDFDocument.load(await readFile(path.join(dir, 'a-merged.pdf')));
		expect(merged.getPages().map(page => page.getWidth())).toEqual([100, 200]);
	});
});

describe('mergePdfsInputSchema', () => {
	test('needs at least two PDFs', () => {
		expect(mergePdfsInputSchema.safeParse({ outputDir: null, paths: ['/a.pdf'] }).success).toBe(false);
		expect(mergePdfsInputSchema.safeParse({ outputDir: null, paths: ['/a.pdf', '/b.pdf'] }).success).toBe(true);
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
		expect(one.ok && one.value).toMatchObject({ outputs: [path.join(dir, 'doc-part-1.pdf'), path.join(dir, 'doc-part-2.pdf')] });
		const two = await run();
		expect(two.ok && two.value).toMatchObject({ outputs: [path.join(dir, 'doc-part-1-1.pdf'), path.join(dir, 'doc-part-2-1.pdf')] });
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
