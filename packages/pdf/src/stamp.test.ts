import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { degrees, PDFDocument } from '@cantoo/pdf-lib';
import sharp from 'sharp';
import { stampPdf } from './stamp';
import { stampPdfsTask } from './task';
import { pdfToImages } from './to-images';

let dir = '';

beforeEach(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'kibo-pdf-stamp-'));
});

afterEach(async () => {
	await rm(dir, { force: true, recursive: true });
});

const write = async (name: string, pages: { rotate: number; size: [number, number] }[]): Promise<string> => {
	const document = await PDFDocument.create();
	for (const { rotate, size } of pages) document.addPage(size).setRotation(degrees(rotate));
	const file = path.join(dir, name);
	await writeFile(file, await document.save());
	return file;
};

const render = async (input: string): Promise<Buffer[]> => {
	const files: string[] = [];
	await pdfToImages({
		dpi: 72,
		format: 'png',
		input,
		outputFor: page => {
			const file = path.join(dir, `page-${page}.png`);
			files.push(file);
			return Promise.resolve(file);
		},
	});
	return Promise.all(
		files.map(async file =>
			sharp(await readFile(file))
				.greyscale()
				.raw()
				.toBuffer()
		)
	);
};

describe('stampPdf', () => {
	test('puts the watermark and the number where the reader sees them on rotated pages', async () => {
		// Three pages that look the same, 300 by 400: one upright and two turned.
		const input = await write('turned.pdf', [
			{ rotate: 0, size: [300, 400] },
			{ rotate: 90, size: [400, 300] },
			{ rotate: 270, size: [400, 300] },
		]);
		// Each is stamped on its own so they all get the number 1 and can be compared.
		const single: Buffer[] = [];
		for (const index of [0, 1, 2]) {
			const source = await PDFDocument.load(await readFile(input));
			const one = await PDFDocument.create();
			for (const page of await one.copyPages(source, [index])) one.addPage(page);
			const file = path.join(dir, `one-${index}.pdf`);
			await writeFile(file, await one.save());
			const output = path.join(dir, `out-${index}.pdf`);
			await stampPdf({ input: file, numbers: 'bottomRight', output, watermark: { opacity: 100, position: 'center', text: 'DRAFT' } });
			single.push(...(await render(output)));
		}

		const [upright = Buffer.alloc(0), ...turned] = single;
		expect(upright.some(value => value < 128)).toBe(true);
		for (const pixels of turned) {
			expect(pixels.length).toBe(upright.length);
			// Antialiasing may differ by a few pixels; a misplaced text differs by thousands.
			expect(pixels.filter((value, i) => Math.abs(value - (upright[i] ?? 0)) > 64).length).toBeLessThan(100);
		}
	});

	test('refuses text the font cannot draw and saves nothing', async () => {
		const input = await write('a.pdf', [{ rotate: 0, size: [300, 400] }]);
		const result = await stampPdf({ input, numbers: null, output: path.join(dir, 'out.pdf'), watermark: { opacity: 30, position: 'top', text: '机密' } });
		expect(result.ok ? null : result.error.issues[0]?.key).toBe('pdf.unsupportedText');
		expect(await readdir(dir)).toEqual(['a.pdf']);
	});
});

describe('stampPdfsTask', () => {
	test('names the result and goes on after a failure', async () => {
		const broken = path.join(dir, 'broken.pdf');
		await writeFile(broken, 'not a pdf');
		const good = await write('good.pdf', [{ rotate: 0, size: [300, 400] }]);
		const result = await stampPdfsTask({ numbers: 'bottomCenter', outputDir: null, paths: [broken, good], watermark: null }, () => undefined);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.value.outputs.map(output => path.basename(output.path))).toEqual(['good-stamped.pdf']);
		expect(result.value.issues.map(issue => [issue.key, issue.field])).toEqual([['pdf.invalidFile', broken]]);
	});
});
