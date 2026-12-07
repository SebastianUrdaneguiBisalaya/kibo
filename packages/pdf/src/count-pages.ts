import { readFile } from 'node:fs/promises';
import { PDFDocument } from '@cantoo/pdf-lib';

/** The number of pages of the PDF at `input`, or null when it cannot be read (corrupt or password protected). */
export const countPdfPages = async (input: string): Promise<number | null> => {
	try {
		return (await PDFDocument.load(await readFile(input))).getPageCount();
	} catch {
		return null;
	}
};
