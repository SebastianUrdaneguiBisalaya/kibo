import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { degrees, PDFDocument } from '@cantoo/pdf-lib';
import { organizePdfTask } from './task';
import { writeTestPdf } from './test-pdfs';

let dir = '';

beforeEach(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'kibo-pdf-organize-'));
});

afterEach(async () => {
	await rm(dir, { force: true, recursive: true });
});

const pagesOf = async (file: string) => (await PDFDocument.load(await readFile(file))).getPages();

/** Runs the task and returns the file it saved. */
const organize = async (input: string, pages: { page: number; rotate: 0 | 90 | 180 | 270 }[], extract = false): Promise<string> => {
	const result = await organizePdfTask({ extract, outputDir: null, pages, path: input }, () => undefined);
	if (!result.ok) throw new Error(result.error.issues[0]?.detail);
	return result.value.outputs[0]?.path ?? '';
};

describe('organizePdfTask', () => {
	test('saves only the asked pages, in the asked order', async () => {
		const input = await writeTestPdf(path.join(dir, 'a.pdf'), [100, 110, 120]);
		const output = await organize(input, [
			{ page: 3, rotate: 0 },
			{ page: 1, rotate: 0 },
		]);
		expect((await pagesOf(output)).map(page => page.getWidth())).toEqual([120, 100]);
	});

	test('adds the turn to the rotation a page already has', async () => {
		const input = path.join(dir, 'turned.pdf');
		const document = await PDFDocument.create();
		document.addPage([100, 100]).setRotation(degrees(90));
		document.addPage([100, 100]).setRotation(degrees(90));
		await writeFile(input, await document.save());
		const output = await organize(input, [
			{ page: 1, rotate: 90 },
			{ page: 2, rotate: 270 },
		]);
		expect((await pagesOf(output)).map(page => page.getRotation().angle)).toEqual([180, 0]);
	});

	test('names the result after what was done and never overwrites', async () => {
		const input = await writeTestPdf(path.join(dir, 'a.pdf'), [100]);
		const pages = [{ page: 1, rotate: 0 as const }];
		const names = [await organize(input, pages), await organize(input, pages), await organize(input, pages, true)].map(file => path.basename(file));
		expect(names).toEqual(['a-organized.pdf', 'a-organized-1.pdf', 'a-extracted.pdf']);
	});
});
