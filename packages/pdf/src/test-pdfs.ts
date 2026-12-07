import { writeFile } from 'node:fs/promises';
import { PDFDocument } from '@cantoo/pdf-lib';

/** A PDF whose pages have the given widths, so a merged page can be traced back to its source. */
export const writeTestPdf = async (file: string, widths: number[]): Promise<string> => {
	const document = await PDFDocument.create();
	for (const width of widths) document.addPage([width, 200]);
	await writeFile(file, await document.save());
	return file;
};
