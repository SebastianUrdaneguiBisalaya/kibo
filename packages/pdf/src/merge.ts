import { readFile, rm, writeFile } from 'node:fs/promises';
import { PDFDocument } from '@cantoo/pdf-lib';
import { fail, ok, type Result } from '@kibo/core';

export type MergedPdf = { output: string; pages: number };

/**
 * Merges the PDFs at `inputs`, in the given order, into one PDF at `output`. The library has no streaming mode and the
 * copied pages keep a reference to their source, so every input PDF and the merged document are held in memory at the
 * same time: very large PDFs, or many of them, need several times their total size in free memory. A file that cannot
 * be read as a PDF (corrupt) fails the merge with the `pdf.invalidFile` issue for that file and nothing is saved.
 * Password protected PDFs are not supported: the library is expected to reject them the same way, but that is not
 * guaranteed or tested.
 */
export const mergePdfs = async ({ inputs, output }: { inputs: string[]; output: string }): Promise<Result<MergedPdf>> => {
	const merged = await PDFDocument.create();
	for (const input of inputs) {
		try {
			const source = await PDFDocument.load(await readFile(input));
			for (const page of await merged.copyPages(source, source.getPageIndices())) merged.addPage(page);
		} catch (error) {
			return fail('validation', 'pdf.invalidFile', { detail: error instanceof Error ? error.message : String(error), field: input });
		}
	}
	try {
		await writeFile(output, await merged.save());
		return ok({ output, pages: merged.getPageCount() });
	} catch (error) {
		await rm(output, { force: true });
		return fail('internal', 'pdf.processingFailed', { detail: error instanceof Error ? error.message : String(error), field: output });
	}
};
