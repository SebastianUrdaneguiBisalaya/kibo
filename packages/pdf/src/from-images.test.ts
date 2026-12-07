import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PDFDocument } from '@cantoo/pdf-lib';
import sharp from 'sharp';
import { pdfFromImages } from './from-images';

let dir = '';

beforeEach(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'kibo-pdf-images-'));
});

afterEach(async () => {
	await rm(dir, { force: true, recursive: true });
});

const image = (width: number, height: number) => sharp({ create: { background: '#888888', channels: 3, height, width } });

/** The size of every page of a PDF, in points. */
const pageSizes = async (file: string) => (await PDFDocument.load(await readFile(file))).getPages().map(page => [page.getWidth(), page.getHeight()]);

describe('pdfFromImages', () => {
	test('makes a page per image, in the given order and with its size', async () => {
		const wide = path.join(dir, 'wide.png');
		const tall = path.join(dir, 'tall.webp');
		await image(400, 200).png().toFile(wide);
		await image(100, 300).webp().toFile(tall);
		const output = path.join(dir, 'out.pdf');
		const result = await pdfFromImages({ output, paths: [tall, wide] });
		expect(result.ok && result.value.pages).toBe(2);
		// A pixel is 0.75 points.
		expect(await pageSizes(output)).toEqual([
			[75, 225],
			[300, 150],
		]);
	});

	test('turns a rotated photo upright', async () => {
		const photo = path.join(dir, 'photo.jpg');
		// Orientation 6: stored lying down, meant to be seen turned a quarter.
		await image(400, 200).jpeg().withMetadata({ orientation: 6 }).toFile(photo);
		const output = path.join(dir, 'out.pdf');
		const result = await pdfFromImages({ output, paths: [photo] });
		expect(result.ok).toBe(true);
		expect(await pageSizes(output)).toEqual([[150, 300]]);
	});

	test('fails on a damaged image, names it and saves nothing', async () => {
		const good = path.join(dir, 'good.png');
		const broken = path.join(dir, 'broken.png');
		await image(10, 10).png().toFile(good);
		await writeFile(broken, 'not an image');
		const result = await pdfFromImages({ output: path.join(dir, 'out.pdf'), paths: [good, broken] });
		expect(result.ok || result.error.issues.map(issue => [issue.key, issue.field])).toEqual([['image.invalidFile', broken]]);
		expect((await readdir(dir)).sort()).toEqual(['broken.png', 'good.png']);
	});
});
