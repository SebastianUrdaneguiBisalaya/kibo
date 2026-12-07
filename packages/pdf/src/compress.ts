import { readFile, rm, stat, writeFile } from 'node:fs/promises';
import { decodePDFRawStream, PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber, PDFRawStream, PDFStream } from '@cantoo/pdf-lib';
import { fail, ok, type Result } from '@kibo/core';
import sharp from 'sharp';

export type CompressedPdf = { inputBytes: number; output: string; outputBytes: number };

const name = (value: string) => PDFName.of(value);

/** The longest side, in pixels, an image keeps at `quality`: 600 px at 1 up to 2500 px at 100. */
const maxEdge = (quality: number): number => 500 + quality * 20;

type Channels = 1 | 3 | 4;
type Encoding = 'dct' | 'flate';

/** How many colour channels the image has: DeviceGray/RGB/CMYK, or an ICC profile with its own `N`; null for any other colour space. */
const channelsOf = (dict: PDFDict): Channels | null => {
	const colourspace = dict.lookup(name('ColorSpace'));
	if (colourspace === name('DeviceGray')) return 1;
	if (colourspace === name('DeviceRGB')) return 3;
	if (colourspace === name('DeviceCMYK')) return 4;
	if (!(colourspace instanceof PDFArray) || colourspace.lookup(0) !== name('ICCBased')) return null;
	const profile = colourspace.lookup(1);
	const count = profile instanceof PDFStream ? profile.dict.lookup(name('N')) : undefined;
	const channels = count instanceof PDFNumber ? count.asNumber() : 0;
	return channels === 1 || channels === 3 || channels === 4 ? channels : null;
};

/**
 * What can be recompressed alone: an 8 bit JPEG (DCT) or Flate image in a grey, RGB or CMYK space (a Flate CMYK image is
 * left as it is). Stencil masks, colour key masks (`Mask` array) and `Decode` arrays would change if the pixels were
 * recompressed, so those images are left as they are. A soft mask (`SMask`) is its own image, so the picture it covers
 * can be recompressed.
 */
const imageKind = (dict: PDFDict): { channels: Channels; encoding: Encoding } | null => {
	if (dict.get(name('Subtype')) !== name('Image') || dict.has(name('ImageMask')) || dict.has(name('Decode')) || dict.lookup(name('Mask')) instanceof PDFArray) return null;
	const bits = dict.lookup(name('BitsPerComponent'));
	if (!(bits instanceof PDFNumber) || bits.asNumber() !== 8) return null;
	const channels = channelsOf(dict);
	const filter = dict.get(name('Filter'));
	if (channels === null) return null;
	if (filter === name('DCTDecode')) return { channels, encoding: 'dct' };
	if (filter === name('FlateDecode') && channels !== 4) return { channels, encoding: 'flate' };
	return null;
};

const colourspaceOf = (channels: Channels) => (channels === 1 ? 'b-w' : channels === 3 ? 'srgb' : 'cmyk');

/** The image as a smaller JPEG with its size, or null when it could not be read. */
const recompress = async (image: PDFRawStream, { channels, encoding }: { channels: Channels; encoding: Encoding }, quality: number) => {
	try {
		const width = image.dict.lookup(name('Width'));
		const height = image.dict.lookup(name('Height'));
		if (!(width instanceof PDFNumber) || !(height instanceof PDFNumber)) return null;
		const pixels = encoding === 'dct' ? image.getContents() : decodePDFRawStream(image).decode();
		if (encoding === 'flate' && pixels.length !== width.asNumber() * height.asNumber() * channels) return null;
		const edge = maxEdge(quality);
		const source = encoding === 'dct' ? sharp(pixels, { failOn: 'error' }) : sharp(pixels, { failOn: 'error', raw: { channels, height: height.asNumber(), width: width.asNumber() } });
		const { data, info } = await source
			.resize({ fit: 'inside', height: edge, width: edge, withoutEnlargement: true })
			.toColourspace(colourspaceOf(channels))
			.jpeg({ mozjpeg: true, quality })
			.toBuffer({ resolveWithObject: true });
		return { data, height: info.height, width: info.width };
	} catch {
		return null;
	}
};

/**
 * Compresses the PDF at `input` into `output` without any external program: every embedded JPEG image (grey, RGB, CMYK
 * or with an ICC profile) and every Flate image (grey, RGB or ICC; turned into a JPEG) is downscaled (longest side up to
 * 500 + 20 × `quality` px) and recompressed with sharp at `quality` (1 smallest, 100 best), and the file is saved with
 * object streams. An image that cannot be read, that does not get smaller, or that has a stencil mask, a colour key mask
 * or a `Decode` array, is left as it is. The gain comes from PDFs with many images (scans, photos): a PDF of text barely shrinks. When the result is
 * not smaller than the original it is not saved and the answer is the `pdf.notSmaller` issue. The library has no
 * streaming mode, so the whole PDF is held in memory. A corrupt or password protected PDF fails with `pdf.invalidFile`.
 */
export const compressPdf = async ({
	input,
	onImage,
	output,
	quality,
}: {
	input: string;
	/** Called after each image that can be recompressed, with how many are done. */
	onImage?: (done: number, total: number) => void;
	output: string;
	quality: number;
}): Promise<Result<CompressedPdf>> => {
	let document: PDFDocument;
	try {
		document = await PDFDocument.load(await readFile(input));
	} catch (error) {
		return fail('validation', 'pdf.invalidFile', { detail: error instanceof Error ? error.message : String(error), field: input });
	}

	try {
		const images = document.context.enumerateIndirectObjects().flatMap(([ref, object]) => {
			const kind = object instanceof PDFRawStream ? imageKind(object.dict) : null;
			return object instanceof PDFRawStream && kind !== null ? [{ kind, object, ref }] : [];
		});
		for (const [index, { kind, object, ref }] of images.entries()) {
			const smaller = await recompress(object, kind, quality);
			onImage?.(index + 1, images.length);
			if (smaller === null || smaller.data.length >= object.getContents().length) continue;
			const dict = object.dict.clone(document.context);
			dict.set(name('Filter'), name('DCTDecode'));
			dict.delete(name('DecodeParms'));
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
