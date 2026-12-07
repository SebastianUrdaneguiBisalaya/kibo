import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { countPdfPages } from './count-pages';
import { writeEncryptedTestPdf, writeTestPdf } from './test-pdfs';

let dir = '';

beforeEach(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'kibo-count-'));
});

afterEach(async () => {
	await rm(dir, { force: true, recursive: true });
});

describe('countPdfPages', () => {
	test('counts the pages, and answers null for a corrupt or password protected PDF', async () => {
		const broken = path.join(dir, 'broken.pdf');
		await writeFile(broken, 'not a pdf');
		expect(await countPdfPages(await writeTestPdf(path.join(dir, 'a.pdf'), [100, 110, 120]))).toBe(3);
		expect(await countPdfPages(broken)).toBeNull();
		expect(await countPdfPages(await writeEncryptedTestPdf(path.join(dir, 'locked.pdf')))).toBeNull();
	});
});
