import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { writeTestImage } from './test-images';
import { imageThumbnail } from './thumbnail';

let dir = '';

beforeEach(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'kibo-image-thumb-'));
});

afterEach(async () => {
	await rm(dir, { force: true, recursive: true });
});

const sizeOf = async (dataUrl: string) => {
	const { height, width } = await sharp(Buffer.from(dataUrl.split(',')[1] ?? '', 'base64')).metadata();
	return [width, height];
};

describe('imageThumbnail', () => {
	test('shrinks a large image and does not enlarge a small one', async () => {
		const large = await imageThumbnail(await writeTestImage(path.join(dir, 'large.jpg')), 240);
		const small = path.join(dir, 'small.png');
		await sharp({ create: { background: '#fff', channels: 3, height: 20, width: 30 } })
			.png()
			.toFile(small);
		const kept = await imageThumbnail(small, 240);

		expect(large.ok && (await sizeOf(large.value))).toEqual([240, 180]);
		expect(kept.ok && (await sizeOf(kept.value))).toEqual([30, 20]);
	});

	test('answers file.unreadable for a broken image', async () => {
		const broken = path.join(dir, 'broken.png');
		await writeFile(broken, 'not an image');
		const result = await imageThumbnail(broken, 240);
		expect(result.ok || result.error.issues[0]?.key).toBe('file.unreadable');
	});
});
