import { writeFile } from 'node:fs/promises';
import { deflateSync } from 'node:zlib';
import { PDFDocument, PDFName, type PDFObject, PDFRawStream } from '@cantoo/pdf-lib';
import sharp from 'sharp';

/** A PDF whose pages have the given widths, so a merged page can be traced back to its source. */
export const writeTestPdf = async (file: string, widths: number[]): Promise<string> => {
	const document = await PDFDocument.create();
	for (const width of widths) document.addPage([width, 200]);
	await writeFile(file, await document.save());
	return file;
};

/** A one page PDF protected with a password. */
export const writeEncryptedTestPdf = async (file: string): Promise<string> => {
	const document = await PDFDocument.create();
	document.addPage();
	await document.encrypt({ ownerPassword: 'owner', userPassword: 'secret' });
	await writeFile(file, await document.save());
	return file;
};

/** A PDF with `pages` pages, each one a large noisy JPEG that compresses well at a lower quality. */
export const writeImagePdf = async (file: string, pages = 2): Promise<string> => {
	const width = 1600;
	const height = 1000;
	const pixels = Buffer.alloc(width * height * 3);
	let seed = 7;
	for (let index = 0; index < pixels.length; index++) {
		seed = (seed * 1103515245 + 12345) % 2147483648;
		pixels[index] = (seed >> 16) & 255;
	}
	const jpeg = await sharp(pixels, { raw: { channels: 3, height, width } })
		.jpeg({ quality: 95 })
		.toBuffer();
	const document = await PDFDocument.create();
	for (let page = 0; page < pages; page++) {
		const image = await document.embedJpg(jpeg);
		document.addPage([400, 250]).drawImage(image, { height: 250, width: 400, x: 0, y: 0 });
	}
	await writeFile(file, await document.save());
	return file;
};

export type ImageSpec = 'cmyk-jpeg' | 'flate-rgb' | 'icc-jpeg' | 'key-masked-jpeg';

const WIDTH = 1600;
const HEIGHT = 1000;

/** A smooth picture with a little noise: it takes many bytes as Flate or a high quality JPEG, and far fewer as a lower quality JPEG. */
const pictureOf = (channels: 3 | 4): Buffer => {
	const pixels = Buffer.alloc(WIDTH * HEIGHT * channels);
	let seed = 1;
	for (let index = 0; index < pixels.length; index++) {
		seed = (seed * 1664525 + 1013904223) >>> 0;
		pixels[index] = (Math.sin(index / 3000) * 80 + 128 + ((seed >>> 24) % 24)) & 255;
	}
	return pixels;
};

/** A PDF with one page per spec, each page showing one 1600 × 1000 image stored as that spec says (Flate, JPEG with an ICC profile, CMYK JPEG, or JPEG with a colour key mask). */
export const writeImagesPdf = async (file: string, specs: ImageSpec[]): Promise<string> => {
	const document = await PDFDocument.create();
	const rgb = pictureOf(3);
	const rgbJpeg = await sharp(rgb, { raw: { channels: 3, height: HEIGHT, width: WIDTH } })
		.jpeg({ quality: 95 })
		.toBuffer();
	for (const spec of specs) {
		const common = { BitsPerComponent: 8, Height: HEIGHT, Subtype: 'Image', Type: 'XObject', Width: WIDTH };
		let bytes: Uint8Array = rgbJpeg;
		let extra: Record<string, string | number | PDFObject | (number | PDFObject)[]> = { ColorSpace: 'DeviceRGB', Filter: 'DCTDecode' };
		if (spec === 'flate-rgb') {
			bytes = deflateSync(rgb);
			extra = { ColorSpace: 'DeviceRGB', Filter: 'FlateDecode' };
		} else if (spec === 'icc-jpeg') {
			const profile = document.context.register(document.context.stream(new Uint8Array(10), { N: 3 }));
			extra = { ColorSpace: [PDFName.of('ICCBased'), profile], Filter: 'DCTDecode' };
		} else if (spec === 'cmyk-jpeg') {
			bytes = await sharp(pictureOf(4), { raw: { channels: 4, height: HEIGHT, width: WIDTH } })
				.toColourspace('cmyk')
				.jpeg({ quality: 95 })
				.toBuffer();
			extra = { ColorSpace: 'DeviceCMYK', Filter: 'DCTDecode' };
		} else {
			extra = { ColorSpace: 'DeviceRGB', Filter: 'DCTDecode', Mask: [0, 5, 0, 5, 0, 5] };
		}
		const image = document.context.register(PDFRawStream.of(document.context.obj({ ...common, ...extra, Length: bytes.length }), bytes));
		const page = document.addPage([400, 250]);
		page.node.Resources()?.set(PDFName.of('XObject'), document.context.obj({ Im: image }));
		page.node.set(PDFName.of('Contents'), document.context.register(document.context.stream('q 400 0 0 250 0 0 cm /Im Do Q')));
	}
	await writeFile(file, await document.save());
	return file;
};
