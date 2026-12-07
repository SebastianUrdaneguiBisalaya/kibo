import { fail, type Issue, parseWith } from '@kibo/core';
import { describeOutput, outputPath } from '@kibo/files';
import type { OutputFile, TaskHandler } from '@kibo/tasks';
import { compressPdf } from './compress';
import {
	COMPRESSED_SUFFIX,
	compressPdfsInputSchema,
	MERGED_SUFFIX,
	mergePdfsInputSchema,
	organizePdfInputSchema,
	PAGE_IMAGE_DPI,
	passwordPdfsInputSchema,
	pdfFromImagesInputSchema,
	pdfToImagesInputSchema,
	SPLIT_SUFFIX,
	splitPdfInputSchema,
	stampPdfsInputSchema,
} from './contract';
import { pdfFromImages } from './from-images';
import { mergePdfs } from './merge';
import { protectPdf, unlockPdf } from './password';
import { type SplitPart, splitPdf } from './split';
import { stampPdf } from './stamp';
import { pdfToImages } from './to-images';

/**
 * Merges the chosen pages, in order, into one file saved next to the PDF of the first page (or in the chosen folder)
 * with the `-merged` suffix. Never overwrites an existing file.
 */
export const mergePdfsTask: TaskHandler = async (rawInput, report) => {
	const parsed = parseWith(mergePdfsInputSchema, rawInput);
	if (!parsed.ok) return parsed;
	const { outputDir, pages } = parsed.value;
	const [first] = pages;
	if (first === undefined) return fail('validation', 'pdf.invalidFile', { detail: 'No page to merge' });

	const output = await outputPath({ input: first.path, outputDir: outputDir ?? undefined, suffix: MERGED_SUFFIX });
	const result = await mergePdfs({ onInput: (file, state) => report({ file, state, step: null }), output, pages });
	if (!result.ok) return result;
	return { ok: true, value: { issues: [], outputs: [await describeOutput([...new Set(pages.map(page => page.path))], result.value.output)] } };
};

/**
 * Makes one PDF out of the images, in order, named after the first one and saved next to it (or in the chosen folder).
 * Never overwrites an existing file.
 */
export const pdfFromImagesTask: TaskHandler = async (rawInput, report) => {
	const parsed = parseWith(pdfFromImagesInputSchema, rawInput);
	if (!parsed.ok) return parsed;
	const { outputDir, paths } = parsed.value;
	const [first] = paths;
	if (first === undefined) return fail('validation', 'image.invalidFile', { detail: 'No image' });

	const output = await outputPath({ extension: '.pdf', input: first, outputDir: outputDir ?? undefined, suffix: '' });
	const result = await pdfFromImages({ onInput: (file, state) => report({ file, state, step: null }), output, paths });
	if (!result.ok) return result;
	return { ok: true, value: { issues: [], outputs: [await describeOutput(paths, result.value.output)] } };
};

/**
 * Splits a PDF into one file per page range, saved next to the original (or in the chosen folder) as
 * `<name>-part-1.pdf`, `<name>-part-2.pdf`... in the order of the ranges. Never overwrites an existing file.
 */
export const splitPdfTask: TaskHandler = async (rawInput, report) => {
	const parsed = parseWith(splitPdfInputSchema, rawInput);
	if (!parsed.ok) return parsed;
	const { outputDir, path: input, ranges } = parsed.value;

	const parts: SplitPart[] = [];
	for (const [index, range] of ranges.entries()) {
		parts.push({ ...range, output: await outputPath({ input, outputDir: outputDir ?? undefined, suffix: `${SPLIT_SUFFIX}-${index + 1}` }) });
	}
	report({ file: input, state: 'working', step: { done: 0, total: parts.length } });
	const result = await splitPdf({ input, onPart: done => report({ file: input, state: 'working', step: { done, total: parts.length } }), parts });
	report({ file: input, state: result.ok ? 'done' : 'failed', step: null });
	if (!result.ok) return result;
	return { ok: true, value: { issues: [], outputs: await Promise.all(result.value.outputs.map(output => describeOutput([input], output))) } };
};

const NOT_SMALLER_KEY = 'pdf.notSmaller';

/**
 * Compresses several PDFs, one at a time (each is held in memory), saving each next to its original (or in the chosen
 * folder) with the `-compressed` suffix. A file that fails, or that does not get smaller, is reported and the rest keep
 * going; the task fails only when nothing was saved and something went wrong.
 */
export const compressPdfsTask: TaskHandler = async (rawInput, report) => {
	const parsed = parseWith(compressPdfsInputSchema, rawInput);
	if (!parsed.ok) return parsed;
	const { outputDir, paths, quality } = parsed.value;

	const outputs: OutputFile[] = [];
	const issues: Issue[] = [];
	for (const input of paths) {
		report({ file: input, state: 'working', step: null });
		const output = await outputPath({ input, outputDir: outputDir ?? undefined, suffix: COMPRESSED_SUFFIX });
		const result = await compressPdf({ input, onImage: (done, total) => report({ file: input, state: 'working', step: { done, total } }), output, quality });
		if (result.ok) outputs.push(await describeOutput([input], result.value.output));
		else issues.push(...result.error.issues);
		report({ file: input, state: result.ok || result.error.issues.every(issue => issue.key === NOT_SMALLER_KEY) ? 'done' : 'failed', step: null });
	}

	if (outputs.length === 0 && issues.some(issue => issue.key !== NOT_SMALLER_KEY)) return { error: { code: 'internal', issues }, ok: false };
	return { ok: true, value: { issues, outputs } };
};

/**
 * Saves each page of the PDFs as an image, `<name>-page-1.jpg`..., next to its PDF (or in the chosen folder). Never
 * overwrites an existing file. A PDF that fails is reported and the rest keep going; the task fails only when nothing
 * was saved.
 */
export const pdfToImagesTask: TaskHandler = async (rawInput, report) => {
	const parsed = parseWith(pdfToImagesInputSchema, rawInput);
	if (!parsed.ok) return parsed;
	const { format, outputDir, paths, resolution } = parsed.value;

	const outputs: OutputFile[] = [];
	const issues: Issue[] = [];
	for (const input of paths) {
		report({ file: input, state: 'working', step: null });
		const result = await pdfToImages({
			dpi: PAGE_IMAGE_DPI[resolution],
			format,
			input,
			onPage: (done, total) => report({ file: input, state: 'working', step: { done, total } }),
			outputFor: page => outputPath({ extension: `.${format}`, input, outputDir: outputDir ?? undefined, suffix: `-page-${page}` }),
		});
		if (result.ok) for (const output of result.value.outputs) outputs.push(await describeOutput([input], output));
		else issues.push(...result.error.issues);
		report({ file: input, state: result.ok ? 'done' : 'failed', step: null });
	}

	if (outputs.length === 0 && issues.length > 0) return { error: { code: 'internal', issues }, ok: false };
	return { ok: true, value: { issues, outputs } };
};

/**
 * Saves the chosen pages of a PDF, in order and turned as asked, next to it (or in the chosen folder) as
 * `<name>-organized.pdf`, or `<name>-extracted.pdf` for a selection. Never overwrites an existing file.
 */
export const organizePdfTask: TaskHandler = async (rawInput, report) => {
	const parsed = parseWith(organizePdfInputSchema, rawInput);
	if (!parsed.ok) return parsed;
	const { extract, outputDir, pages, path: input } = parsed.value;

	const output = await outputPath({ input, outputDir: outputDir ?? undefined, suffix: extract ? '-extracted' : '-organized' });
	const result = await mergePdfs({ onInput: (file, state) => report({ file, state, step: null }), output, pages: pages.map(page => ({ ...page, path: input })) });
	if (!result.ok) return result;
	return { ok: true, value: { issues: [], outputs: [await describeOutput([input], result.value.output)] } };
};

/**
 * Stamps the watermark and page numbers on each PDF, saved next to its original (or in the chosen folder) with the
 * `-stamped` suffix. A PDF that fails is reported and the rest keep going; the task fails only when nothing was saved.
 */
export const stampPdfsTask: TaskHandler = async (rawInput, report) => {
	const parsed = parseWith(stampPdfsInputSchema, rawInput);
	if (!parsed.ok) return parsed;
	const { numbers, outputDir, paths, watermark } = parsed.value;

	const outputs: OutputFile[] = [];
	const issues: Issue[] = [];
	for (const input of paths) {
		report({ file: input, state: 'working', step: null });
		const output = await outputPath({ input, outputDir: outputDir ?? undefined, suffix: '-stamped' });
		const result = await stampPdf({ input, numbers, output, watermark });
		if (result.ok) outputs.push(await describeOutput([input], result.value.output));
		else issues.push(...result.error.issues);
		report({ file: input, state: result.ok ? 'done' : 'failed', step: null });
	}

	if (outputs.length === 0 && issues.length > 0) return { error: { code: 'internal', issues }, ok: false };
	return { ok: true, value: { issues, outputs } };
};

const passwordTask =
	(apply: typeof protectPdf, suffix: string): TaskHandler =>
	async (rawInput, report) => {
		const parsed = parseWith(passwordPdfsInputSchema, rawInput);
		if (!parsed.ok) return parsed;
		const { outputDir, password, paths } = parsed.value;

		const outputs: OutputFile[] = [];
		const issues: Issue[] = [];
		for (const input of paths) {
			report({ file: input, state: 'working', step: null });
			const output = await outputPath({ input, outputDir: outputDir ?? undefined, suffix });
			const result = await apply({ input, output, password });
			if (result.ok) outputs.push(await describeOutput([input], result.value.output));
			else issues.push(...result.error.issues);
			report({ file: input, state: result.ok ? 'done' : 'failed', step: null });
		}

		if (outputs.length === 0 && issues.length > 0) return { error: { code: 'internal', issues }, ok: false };
		return { ok: true, value: { issues, outputs } };
	};

/** Protects each PDF with the password, saved with the `-protected` suffix; one that fails does not stop the rest. */
export const protectPdfsTask: TaskHandler = passwordTask(protectPdf, '-protected');

/** Removes the password of each PDF, saved with the `-unlocked` suffix; one that fails does not stop the rest. */
export const unlockPdfsTask: TaskHandler = passwordTask(unlockPdf, '-unlocked');
