import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { convertImage } from './convert';
import { convertImagesTask } from './task';

let dir = '';

beforeEach(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'kibo-image-convert-'));
});

afterEach(async () => {
	await rm(dir, { force: true, recursive: true });
});

const write = async (name: string, width: number, height: number): Promise<string> => {
	const file = path.join(dir, name);
	await sharp({ create: { background: '#336699', channels: 3, height, width } }).toFile(file);
	return file;
};

const describeImage = async (file: string) => {
	const { format, height, width } = await sharp(await readFile(file)).metadata();
	return { format, height, width };
};

describe('convertImage', () => {
	test('converts and shrinks keeping the proportions, without enlarging', async () => {
		const big = path.join(dir, 'big.webp');
		await convertImage({ format: 'webp', input: await write('big.png', 400, 200), maxSide: 100, output: big });
		expect(await describeImage(big)).toEqual({ format: 'webp', height: 50, width: 100 });

		const small = path.join(dir, 'small.jpg');
		await convertImage({ format: 'jpg', input: await write('small.png', 40, 20), maxSide: 100, output: small });
		expect(await describeImage(small)).toEqual({ format: 'jpeg', height: 20, width: 40 });
	});

	test('puts a transparent image on white when it becomes a JPG', async () => {
		const input = path.join(dir, 'clear.png');
		await sharp({ create: { background: { alpha: 0, b: 0, g: 0, r: 0 }, channels: 4, height: 8, width: 8 } })
			.png()
			.toFile(input);
		const output = path.join(dir, 'clear.jpg');
		await convertImage({ format: 'jpg', input, maxSide: null, output });
		const pixels = await sharp(await readFile(output))
			.raw()
			.toBuffer();
		expect([...pixels.subarray(0, 3)]).toEqual([255, 255, 255]);
	});
});

describe('convertImagesTask', () => {
	test('keeps each format with "original", names the result and goes on after a failure', async () => {
		const broken = path.join(dir, 'broken.png');
		await writeFile(broken, 'not an image');
		const photo = await write('photo.jpeg', 200, 100);
		const result = await convertImagesTask({ format: 'original', maxSide: 50, outputDir: null, paths: [broken, photo] }, () => undefined);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.value.outputs.map(output => path.basename(output.path))).toEqual(['photo-resized.jpg']);
		expect(result.value.issues.map(issue => [issue.key, issue.field])).toEqual([['image.processingFailed', broken]]);
		expect(await describeImage(path.join(dir, 'photo-resized.jpg'))).toEqual({ format: 'jpeg', height: 25, width: 50 });
	});
});
