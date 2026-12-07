import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PDFDocument } from '@cantoo/pdf-lib';
import { mergePdfsInputSchema } from './contract';
import { mergePdfsTask } from './task';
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
