import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PDFDocument } from '@cantoo/pdf-lib';
import { splitPdf } from './split';
import { writeTestPdf } from './test-pdfs';

let dir = '';

beforeEach(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'kibo-pdf-split-'));
});

afterEach(async () => {
	await rm(dir, { force: true, recursive: true });
});

const widths = async (file: string) => (await PDFDocument.load(await readFile(file))).getPages().map(page => page.getWidth());

describe('splitPdf', () => {
	test('makes one file per range with the right pages, including a single page', async () => {
		const input = await writeTestPdf(path.join(dir, 'in.pdf'), [100, 110, 120, 130, 140]);
		const first = path.join(dir, 'one.pdf');
		const second = path.join(dir, 'two.pdf');
		const result = await splitPdf({
			input,
			parts: [
				{ from: 2, output: first, to: 4 },
				{ from: 5, output: second, to: 5 },
			],
		});
		expect(result.ok && result.value.outputs).toEqual([first, second]);
		expect(await widths(first)).toEqual([110, 120, 130]);
		expect(await widths(second)).toEqual([140]);
	});

	test.each([
		['backwards', { from: 3, to: 2 }],
		['past the last page', { from: 2, to: 9 }],
	])('rejects a range that is %s with pdf.invalidRange and saves nothing, even if another range is valid', async (_name, range) => {
		const input = await writeTestPdf(path.join(dir, 'in.pdf'), [100, 110, 120]);
		const result = await splitPdf({
			input,
			parts: [
				{ from: 1, output: path.join(dir, 'ok.pdf'), to: 1 },
				{ ...range, output: path.join(dir, 'bad.pdf') },
			],
		});
		expect(result.ok).toBe(false);
		if (result.ok) return;
		expect(result.error.issues.map(issue => [issue.key, issue.field])).toEqual([['pdf.invalidRange', `${range.from}-${range.to}`]]);
		expect(await readdir(dir)).toEqual(['in.pdf']);
	});
});
