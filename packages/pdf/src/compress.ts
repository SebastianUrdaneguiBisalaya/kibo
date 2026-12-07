import { readFile, rm, stat, writeFile } from 'node:fs/promises';
import { PDFDict, PDFDocument, PDFName, PDFNumber, PDFRawStream } from '@cantoo/pdf-lib';
import { fail, ok, type Result } from '@kibo/core';
import sharp from 'sharp';

export type CompressedPdf = { inputBytes: number; output: string; outputBytes: number };

const name = (value: string) => PDFName.of(value);

/** The longest side, in pixels, an image keeps at `quality`: 600 px at 1 up to 2500 px at 100. */
const maxEdge = (quality: number): number => 500 + quality * 20;

/** A plain JPEG image (grey or RGB) can be recompressed alone; masks, CMYK, ICC and decode arrays are left as they are. */
const jpegColourspace = (dict: PDFDict): 'b-w' | 'srgb' | null => {
	if (dict.get(name('Subtype')) !== name('Image') || dict.get(name('Filter')) !== name('DCTDecode')) return null;
	if (dict.has(name('ImageMask')) || dict.has(name('Decode'))) return null;
	const colourspace = dict.get(name('ColorSpace'));
	if (colourspace === name('DeviceGray')) return 'b-w';
	if (colourspace === name('DeviceRGB')) return 'srgb';
	return null;
};

/** The recompressed JPEG with its size, or null when the image could not be read. */
const recompress = async (bytes: Uint8Array, colourspace: 'b-w' | 'srgb', quality: number) => {
	try {
		const edge = maxEdge(quality);
		const { data, info } = await sharp(bytes, { failOn: 'error' })
			.resize({ fit: 'inside', height: edge, width: edge, withoutEnlargement: true })
			.toColourspace(colourspace)
			.jpeg({ mozjpeg: true, quality })
			.toBuffer({ resolveWithObject: true });
		return { data, height: info.height, width: info.width };
	} catch {
		return null;
	}
};

/**
 * Compresses the PDF at `input` into `output` without any external program: every embedded grey or RGB JPEG image is
 * downscaled (longest side up to 500 + 20 × `quality` px) and recompressed with sharp at `quality` (1 smallest, 100
 * best), and the file is saved with object streams. An image that cannot be read, or that does not get smaller, is left
 * as it is. The gain comes from PDFs with many images (scans, photos): a PDF of text barely shrinks. When the result is
 * not smaller than the original it is not saved and the answer is the `pdf.notSmaller` issue. The library has no
 * streaming mode, so the whole PDF is held in memory. A corrupt or password protected PDF fails with `pdf.invalidFile`.
 */
export const compressPdf = async ({ input, output, quality }: { input: string; output: string; quality: number }): Promise<Result<CompressedPdf>> => {
	let document: PDFDocument;
	try {
		document = await PDFDocument.load(await readFile(input));
	} catch (error) {
		return fail('validation', 'pdf.invalidFile', { detail: error instanceof Error ? error.message : String(error), field: input });
	}

	try {
		for (const [ref, object] of document.context.enumerateIndirectObjects()) {
			if (!(object instanceof PDFRawStream)) continue;
			const colourspace = jpegColourspace(object.dict);
			if (colourspace === null) continue;
			const smaller = await recompress(object.getContents(), colourspace, quality);
			if (smaller === null || smaller.data.length >= object.getContents().length) continue;
			const dict = object.dict.clone(document.context);
			dict.set(name('Width'), PDFNumber.of(smaller.width));
			dict.set(name('Height'), PDFNumber.of(smaller.height));
			dict.set(name('Length'), PDFNumber.of(smaller.data.length));
			document.context.assign(ref, PDFRawStream.of(dict, smaller.data));
		}
		await writeFile(output, await document.save({ useObjectStreams: true }));
		const inputBytes = (await stat(input)).size;
		const outputBytes = (await stat(output)).size;
		if (outputBytes >= inputBytes) {
			await rm(output, { force: true });
			return fail('validation', 'pdf.notSmaller', {
				detail: `Compressing "${input}" gave ${outputBytes} bytes, not less than ${inputBytes}`,
				field: input,
				params: { inputBytes, outputBytes },
			});
		}
		return ok({ inputBytes, output, outputBytes });
	} catch (error) {
		await rm(output, { force: true });
		return fail('internal', 'pdf.processingFailed', { detail: error instanceof Error ? error.message : String(error), field: input });
	}
};
