import { readFile, rm, writeFile } from 'node:fs/promises';
import { degrees, PDFDocument, type PDFPage } from '@cantoo/pdf-lib';
import { fail, ok, type Result } from '@kibo/core';
import type { MergePage, Rotation } from './contract';

export type MergedPdf = { output: string; pages: number };

type MergeOptions = {
	/** Called as each source file starts and ends. */
	onInput?: (input: string, state: 'working' | 'done' | 'failed') => void;
	output: string;
	pages: (MergePage & { rotate?: Rotation })[];
};

/**
 * Builds one PDF at `output` with the given pages in the given order, mixing files freely. Each source is read once, in
 * the order it first appears. The library has no streaming mode and the copied pages keep a reference to their source,
 * so every source PDF and the merged document are held in memory at the same time: very large PDFs, or many of them,
 * need several times their total size in free memory. A file that cannot be read as a PDF (corrupt or password
 * protected) fails with the `pdf.invalidFile` issue for that file, and a page past the end of its file with
 * `pdf.invalidPage`; in both cases nothing is saved. Password protected PDFs are not supported.
 */
export const mergePdfs = async ({ onInput, output, pages }: MergeOptions): Promise<Result<MergedPdf>> => {
	const merged = await PDFDocument.create();
	// The copy of each requested page, at its position in the result.
	const copies: PDFPage[] = [];
	for (const input of new Set(pages.map(page => page.path))) {
		onInput?.(input, 'working');
		const wanted = [...pages.entries()].filter(([, page]) => page.path === input);
		try {
			const source = await PDFDocument.load(await readFile(input));
			const count = source.getPageCount();
			const missing = wanted.find(([, { page }]) => page > count);
			if (missing) {
				const [, { page }] = missing;
				onInput?.(input, 'failed');
				return fail('validation', 'pdf.invalidPage', { detail: `Page ${page} does not exist in a PDF with ${count} pages`, field: input, params: { page, pages: count } });
			}
			// One call per source, so what its pages share (fonts, images) is copied once.
			const copied = await merged.copyPages(
				source,
				wanted.map(([, { page }]) => page - 1)
			);
			for (const [index, [position]] of wanted.entries()) {
				const copy = copied[index];
				if (!copy) continue;
				const rotate = pages[position]?.rotate ?? 0;
				if (rotate !== 0) copy.setRotation(degrees((copy.getRotation().angle + rotate) % 360));
				copies[position] = copy;
			}
			onInput?.(input, 'done');
		} catch (error) {
			onInput?.(input, 'failed');
			return fail('validation', 'pdf.invalidFile', { detail: error instanceof Error ? error.message : String(error), field: input });
		}
	}
	try {
		for (const copy of copies) merged.addPage(copy);
		await writeFile(output, await merged.save());
		return ok({ output, pages: merged.getPageCount() });
	} catch (error) {
		await rm(output, { force: true });
		return fail('internal', 'pdf.processingFailed', { detail: error instanceof Error ? error.message : String(error), field: output });
	}
};
