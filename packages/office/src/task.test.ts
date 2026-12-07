import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { convertToPdfInputSchema } from './contract';
import { createConvertToPdfTask } from './task';
import { fakeOffice } from './test-office';

let dir = '';

beforeEach(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'kibo-office-task-'));
});

afterEach(async () => {
	await rm(dir, { force: true, recursive: true });
});

describe('createConvertToPdfTask', () => {
	test('keeps going when one document fails and never overwrites a file', async () => {
		const existing = path.join(dir, 'letter.pdf');
		await writeFile(existing, 'mine');
		const broken = path.join(dir, 'broken.docx');
		await writeFile(path.join(dir, 'letter.docx'), 'word');

		const result = await createConvertToPdfTask(fakeOffice)(
			{ binary: 'soffice', outputDir: null, paths: [broken, path.join(dir, 'letter.docx')], tempDir: path.join(dir, 'tmp') },
			() => undefined
		);

		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.value.outputs.map(output => output.path)).toEqual([path.join(dir, 'letter-1.pdf')]);
		expect(result.value.issues.map(issue => [issue.key, issue.field])).toEqual([['office.conversionFailed', broken]]);
		expect(await readFile(existing, 'utf8')).toBe('mine');
	});
});

describe('convertToPdfInputSchema', () => {
	test('drops a program or temporary folder sent by the renderer', () => {
		const parsed = convertToPdfInputSchema.parse({ binary: '/bin/evil', outputDir: null, paths: ['/a.docx'], tempDir: '/' });
		expect(parsed).toEqual({ outputDir: null, paths: ['/a.docx'] });
	});
});
