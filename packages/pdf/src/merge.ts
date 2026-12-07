import { readFile, rm, writeFile } from 'node:fs/promises';
import { PDFDocument } from '@cantoo/pdf-lib';
import { fail, ok, type Result } from '@kibo/core';

export type MergedPdf = { output: string; pages: number };

type MergeOptions = {
	inputs: string[];
	/** Called as each input starts and ends. */
	onInput?: (input: string, state: 'working' | 'done' | 'failed') => void;
	output: string;
};

/**
 * Merges the PDFs at `inputs`, in the given order, into one PDF at `output`. The library has no streaming mode and the
 * copied pages keep a reference to their source, so every input PDF and the merged document are held in memory at the
 * same time: very large PDFs, or many of them, need several times their total size in free memory. A file that cannot
 * be read as a PDF (corrupt or password protected) fails the merge with the `pdf.invalidFile` issue for that file and
 * nothing is saved. Password protected PDFs are not supported.
 */
export const mergePdfs = async ({ inputs, onInput, output }: MergeOptions): Promise<Result<MergedPdf>> => {
	const merged = await PDFDocument.create();
	for (const input of inputs) {
		onInput?.(input, 'working');
		try {
			const source = await PDFDocument.load(await readFile(input));
			for (const page of await merged.copyPages(source, source.getPageIndices())) merged.addPage(page);
			onInput?.(input, 'done');
		} catch (error) {
			onInput?.(input, 'failed');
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
