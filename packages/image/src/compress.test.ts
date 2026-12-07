import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtemp, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { compressImage } from './compress';
import { writeTestImage } from './test-images';

let dir = '';

beforeEach(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'kibo-image-'));
});

afterEach(async () => {
	await rm(dir, { force: true, recursive: true });
});

describe('compressImage', () => {
	for (const name of ['photo.png', 'photo.jpg', 'photo.webp']) {
		test(`makes a ${path.extname(name)} smaller and keeps its format`, async () => {
			const input = await writeTestImage(path.join(dir, name));
			const output = path.join(dir, `out${path.extname(name)}`);
			const result = await compressImage({ input, output, quality: 60 });
			expect(result.ok).toBe(true);
			expect((await stat(output)).size).toBeLessThan((await stat(input)).size);
			if (result.ok) expect(result.value.outputBytes).toBeLessThan(result.value.inputBytes);
		});
	}

	test('rejects an unsupported format with its error key instead of throwing', async () => {
		const input = path.join(dir, 'anim.gif');
		await writeFile(input, 'GIF89a');
		const result = await compressImage({ input, output: path.join(dir, 'out.gif'), quality: 60 });
		expect(result.ok === false && result.error.issues[0]?.key).toBe('image.unsupportedFormat');
	});

	test('reports a corrupt image with its error key instead of throwing', async () => {
		const input = path.join(dir, 'broken.png');
		await writeFile(input, 'not an image');
		const result = await compressImage({ input, output: path.join(dir, 'out.png'), quality: 60 });
		expect(result.ok === false && result.error.issues[0]?.key).toBe('image.processingFailed');
	});

	test('does not save a result that is not smaller, and says so', async () => {
		const input = await writeTestImage(path.join(dir, 'low.jpg'), 10);
		const output = path.join(dir, 'out.jpg');
		const result = await compressImage({ input, output, quality: 100 });
		expect(result.ok === false && result.error.issues[0]?.key).toBe('image.notSmaller');
		expect(await readdir(dir)).toEqual(['low.jpg']);
	});
});
