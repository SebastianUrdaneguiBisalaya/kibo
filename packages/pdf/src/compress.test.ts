import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PDFDocument, PDFName, PDFRawStream } from '@cantoo/pdf-lib';
import { compressPdf } from './compress';
import { type ImageSpec, writeImagePdf, writeImagesPdf, writeTestPdf } from './test-pdfs';

let dir = '';

beforeEach(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'kibo-pdf-compress-'));
});

afterEach(async () => {
	await rm(dir, { force: true, recursive: true });
});

describe('compressPdf', () => {
	test('shrinks a PDF with large images, keeps its pages, and a lower quality gives a smaller file', async () => {
		const input = await writeImagePdf(path.join(dir, 'in.pdf'), 2);
		const high = await compressPdf({ input, output: path.join(dir, 'high.pdf'), quality: 90 });
		const low = await compressPdf({ input, output: path.join(dir, 'low.pdf'), quality: 20 });
		expect(high.ok && low.ok).toBe(true);
		if (!high.ok || !low.ok) return;
		expect(high.value.outputBytes).toBeLessThan((await stat(input)).size);
		expect(low.value.outputBytes).toBeLessThan(high.value.outputBytes);
		expect((await PDFDocument.load(await readFile(low.value.output))).getPageCount()).toBe(2);
	});

	test('answers pdf.notSmaller for a PDF without images and pdf.invalidFile for a corrupt one, saving nothing', async () => {
		const text = await writeTestPdf(path.join(dir, 'text.pdf'), [100]);
		const broken = path.join(dir, 'broken.pdf');
		await writeFile(broken, 'not a pdf');
		const notSmaller = await compressPdf({ input: text, output: path.join(dir, 'a.pdf'), quality: 50 });
		const invalid = await compressPdf({ input: broken, output: path.join(dir, 'b.pdf'), quality: 50 });
		expect(notSmaller.ok || notSmaller.error.issues.map(issue => [issue.key, issue.field])).toEqual([['pdf.notSmaller', text]]);
		expect(invalid.ok || invalid.error.issues.map(issue => [issue.key, issue.field])).toEqual([['pdf.invalidFile', broken]]);
		expect((await readdir(dir)).sort()).toEqual(['broken.pdf', 'text.pdf']);
	});

	const imagesOf = async (file: string) => {
		const document = await PDFDocument.load(await readFile(file));
		return [...document.context.enumerateIndirectObjects()]
			.map(([, object]) => object)
			.filter((object): object is PDFRawStream => object instanceof PDFRawStream && object.dict.get(PDFName.of('Subtype')) === PDFName.of('Image'))
			.map(image => ({ bytes: image.getContents().length, filter: String(image.dict.get(PDFName.of('Filter'))), width: Number(String(image.dict.get(PDFName.of('Width')))) }));
	};

	test.each<[string, ImageSpec]>([
		['a Flate image, turned into a JPEG', 'flate-rgb'],
		['a JPEG with an ICC profile', 'icc-jpeg'],
		['a CMYK JPEG', 'cmyk-jpeg'],
	])('shrinks %s', async (_name, spec) => {
		const input = await writeImagesPdf(path.join(dir, 'in.pdf'), [spec]);
		const result = await compressPdf({ input, output: path.join(dir, 'out.pdf'), quality: 50 });
		expect(result.ok).toBe(true);
		const [before] = await imagesOf(input);
		const [after] = await imagesOf(path.join(dir, 'out.pdf'));
		expect(after?.filter).toBe('/DCTDecode');
		expect(after?.bytes).toBeLessThan(before?.bytes ?? 0);
		expect(after?.width).toBeLessThan(before?.width ?? 0);
	});

	test('leaves an image with a colour key mask as it is while compressing the others', async () => {
		const input = await writeImagesPdf(path.join(dir, 'in.pdf'), ['key-masked-jpeg', 'icc-jpeg']);
		const result = await compressPdf({ input, output: path.join(dir, 'out.pdf'), quality: 50 });
		expect(result.ok).toBe(true);
		const [masked, other] = await imagesOf(path.join(dir, 'out.pdf'));
		const [maskedBefore, otherBefore] = await imagesOf(input);
		expect(masked).toEqual(maskedBefore);
		expect(other?.bytes).toBeLessThan(otherBefore?.bytes ?? 0);
	});
});
