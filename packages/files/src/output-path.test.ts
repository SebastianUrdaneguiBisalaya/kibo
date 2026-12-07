import { describe, expect, test } from 'bun:test';
import { outputPath } from './output-path';

const existing =
	(...taken: string[]) =>
	(filePath: string) =>
		Promise.resolve(taken.includes(filePath));

describe('outputPath', () => {
	test('adds the suffix next to the input and keeps its extension', async () => {
		expect(await outputPath({ input: '/photos/cat.jpg', suffix: '-compressed' }, existing())).toBe('/photos/cat-compressed.jpg');
	});

	test('saves in the output folder when one is given', async () => {
		expect(await outputPath({ input: '/photos/cat.jpg', outputDir: '/out', suffix: '-compressed' }, existing())).toBe('/out/cat-compressed.jpg');
	});

	test('replaces the extension for conversions', async () => {
		expect(await outputPath({ extension: '.pdf', input: '/docs/report.docx', suffix: '' }, existing())).toBe('/docs/report.pdf');
	});

	test('never overwrites: numbers the name while the file exists', async () => {
		const exists = existing('/photos/cat-compressed.jpg', '/photos/cat-compressed-1.jpg');
		expect(await outputPath({ input: '/photos/cat.jpg', suffix: '-compressed' }, exists)).toBe('/photos/cat-compressed-2.jpg');
	});

	test('never returns the input itself when there is no suffix and the extension is the same', async () => {
		expect(await outputPath({ input: '/photos/cat.jpg', suffix: '' }, existing('/photos/cat.jpg'))).toBe('/photos/cat-1.jpg');
	});
});
