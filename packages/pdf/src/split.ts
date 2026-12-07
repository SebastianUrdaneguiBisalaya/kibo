import { readFile, rm, writeFile } from 'node:fs/promises';
import { PDFDocument } from '@cantoo/pdf-lib';
import { fail, ok, type Result } from '@kibo/core';
import { isValidRange, type PageRange } from './contract';

export type SplitPart = PageRange & { output: string };

/**
 * Splits the PDF at `input` into one PDF per part, each with the pages `from` to `to` (1-based, inclusive) saved at its
 * `output`. Every range is checked before anything is written: a range that is backwards or goes past the last page
 * fails with the `pdf.invalidRange` issue and nothing is saved. A file that cannot be read as a PDF (corrupt or password
 * protected) fails with `pdf.invalidFile`. The library has no streaming mode, so the whole source PDF and each part
 * are held in memory. Returns the saved paths, in the order of `parts`;
 * `onPart` is called with the number of parts saved so far.
 */
export const splitPdf = async ({ input, onPart, parts }: { input: string; onPart?: (done: number) => void; parts: SplitPart[] }): Promise<Result<{ outputs: string[] }>> => {
	let source: PDFDocument;
	try {
		source = await PDFDocument.load(await readFile(input));
	} catch (error) {
		return fail('validation', 'pdf.invalidFile', { detail: error instanceof Error ? error.message : String(error), field: input });
	}

	const pages = source.getPageCount();
	for (const { from, to } of parts) {
		if (!isValidRange({ from, to }, pages)) {
			return fail('validation', 'pdf.invalidRange', { detail: `Pages ${from}-${to} are not valid for a PDF with ${pages} pages`, field: `${from}-${to}`, params: { from, pages, to } });
		}
	}

	const outputs: string[] = [];
	try {
		for (const { from, output, to } of parts) {
			const part = await PDFDocument.create();
			for (const page of await part.copyPages(
				source,
				Array.from({ length: to - from + 1 }, (_, offset) => from - 1 + offset)
			)) {
				part.addPage(page);
			}
			await writeFile(output, await part.save());
			outputs.push(output);
			onPart?.(outputs.length);
		}
		return ok({ outputs });
	} catch (error) {
		await Promise.all(parts.map(({ output }) => rm(output, { force: true })));
		return fail('internal', 'pdf.processingFailed', { detail: error instanceof Error ? error.message : String(error), field: input });
	}
};
