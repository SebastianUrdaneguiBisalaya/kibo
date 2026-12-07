import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describeFiles } from './describe-files';

let dir = '';

beforeEach(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'kibo-describe-'));
});

afterEach(async () => {
	await rm(dir, { force: true, recursive: true });
});

describe('describeFiles', () => {
	test('answers name, size and pages in order, counting pages only for PDFs', async () => {
		const image = path.join(dir, 'photo.jpg');
		const pdf = path.join(dir, 'DOC.PDF');
		await writeFile(image, '12345');
		await writeFile(pdf, '123');
		const result = await describeFiles([image, pdf], async () => 7);
		expect(result.ok && result.value).toEqual([
			{ bytes: 5, name: 'photo.jpg', pages: null, path: image },
			{ bytes: 3, name: 'DOC.PDF', pages: 7, path: pdf },
		]);
	});

	test('fails with file.unreadable for a file that is gone', async () => {
		const gone = path.join(dir, 'gone.pdf');
		const result = await describeFiles([gone], async () => 1);
		expect(result.ok || result.error.issues.map(issue => [issue.key, issue.field])).toEqual([['file.unreadable', gone]]);
	});
});
