import { writeFile } from 'node:fs/promises';
import { PDFDocument } from '@cantoo/pdf-lib';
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
