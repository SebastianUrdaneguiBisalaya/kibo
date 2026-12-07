import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { compressImagesTask } from './task';
import { writeAnimatedGif, writeTestImage } from './test-images';

let dir = '';

beforeEach(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'kibo-image-task-'));
});

afterEach(async () => {
	await rm(dir, { force: true, recursive: true });
});

const run = (paths: string[], quality = 60) => compressImagesTask({ outputDir: null, paths, quality }, () => undefined);

describe('compressImagesTask', () => {
	test('keeps going when one file fails, saves the rest and reports the problem', async () => {
		const good = await writeTestImage(path.join(dir, 'good.jpg'));
		const broken = path.join(dir, 'broken.png');
		await writeFile(broken, 'not an image');
		const result = await run([broken, good]);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.value.outputs.map(output => output.path)).toEqual([path.join(dir, 'good-compressed.jpg')]);
		expect(result.value.issues.map(issue => [issue.key, issue.field])).toEqual([['image.processingFailed', broken]]);
	});

	test('compresses PNG, JPG, WebP, AVIF and GIF files in one task', async () => {
		const paths = [
			await writeTestImage(path.join(dir, 'a.png')),
			await writeTestImage(path.join(dir, 'b.jpg')),
			await writeTestImage(path.join(dir, 'c.webp')),
			await writeTestImage(path.join(dir, 'd.avif')),
			await writeAnimatedGif(path.join(dir, 'e.gif')),
		];
		const result = await run(paths);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.value.issues).toEqual([]);
		expect(result.value.outputs.map(output => path.basename(output.path)).sort()).toEqual(['a-compressed.png', 'b-compressed.jpg', 'c-compressed.webp', 'd-compressed.avif', 'e-compressed.gif']);
	});

	test('optimizes SVG files together with images in the same task', async () => {
		const svg = path.join(dir, 'logo.svg');
		await writeFile(svg, '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10">\n  <!-- a comment -->\n  <rect x="0.000" y="0.000" width="10.000" height="10.000"/>\n</svg>\n');
		const photo = await writeTestImage(path.join(dir, 'photo.jpg'));
		const result = await run([svg, photo]);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.value.issues).toEqual([]);
		expect(result.value.outputs.map(output => path.basename(output.path)).sort()).toEqual(['logo-compressed.svg', 'photo-compressed.jpg']);
	});

	test('reports progress for every file', async () => {
		const first = await writeTestImage(path.join(dir, 'a.jpg'));
		const second = await writeTestImage(path.join(dir, 'b.webp'));
		const progress: string[] = [];
		await compressImagesTask({ outputDir: null, paths: [first, second], quality: 60 }, ({ file, state }) => progress.push(`${path.basename(file)} ${state}`));
		expect(progress.sort()).toEqual(['a.jpg done', 'a.jpg working', 'b.webp done', 'b.webp working']);
	});

	test('fails only when nothing was saved and something went wrong', async () => {
		const broken = path.join(dir, 'broken.png');
		await writeFile(broken, 'not an image');
		const result = await run([broken]);
		expect(result.ok).toBe(false);
		expect(await readdir(dir)).toEqual(['broken.png']);
	});

	test('only reports, without failing, the files that did not get smaller', async () => {
		const low = await writeTestImage(path.join(dir, 'low.jpg'), 10);
		const result = await run([low], 100);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.value.outputs).toEqual([]);
		expect(result.value.issues[0]?.key).toBe('image.notSmaller');
	});

	test('rejects an invalid input: no files, or a quality outside 1 to 100', async () => {
		const file = await writeTestImage(path.join(dir, 'a.jpg'));
		expect((await run([])).ok).toBe(false);
		expect((await run([file], 0)).ok).toBe(false);
		expect((await run([file], 101)).ok).toBe(false);
		expect(await readdir(dir)).toEqual(['a.jpg']);
	});
});
