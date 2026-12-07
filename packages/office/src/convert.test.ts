import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { convertWordToPdf, type RunOffice } from './convert';
import { fakeOffice } from './test-office';

let dir = '';

beforeEach(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'kibo-office-'));
});

afterEach(async () => {
	await rm(dir, { force: true, recursive: true });
});

const convert = (name: string, run: RunOffice = fakeOffice) =>
	convertWordToPdf({ binary: 'soffice', input: path.join(dir, name), output: path.join(dir, 'out.pdf'), run, tempDir: path.join(dir, 'tmp') });

describe('convertWordToPdf', () => {
	test('saves the PDF at the output and leaves no temporary files', async () => {
		const result = await convert('letter.docx');
		expect(result.ok).toBe(true);
		expect(await readFile(path.join(dir, 'out.pdf'), 'utf8')).toBe('pdf of letter');
		expect(await readdir(path.join(dir, 'tmp'))).toEqual([]);
	});

	test.each<[string, string, RunOffice]>([
		['the program fails', 'broken.docx', fakeOffice],
		['no PDF comes out', 'letter.doc', async () => undefined],
	])('answers office.conversionFailed and saves nothing when %s', async (_case, name, run) => {
		const result = await convert(name, run);
		expect(result.ok || result.error.issues[0]?.key).toBe('office.conversionFailed');
		expect(await readdir(dir)).toEqual(['tmp']);
		expect(await readdir(path.join(dir, 'tmp'))).toEqual([]);
	});

	test('answers office.unsupportedFormat for another format', async () => {
		const result = await convert('sheet.xlsx');
		expect(result.ok || result.error.issues[0]?.key).toBe('office.unsupportedFormat');
		expect(await readdir(dir)).toEqual([]);
	});
});
