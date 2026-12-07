// Light on purpose: the main process, the preload and `@kibo/ipc` import this file without loading the PDF library.
import { z } from 'zod';

/** The kind the main process passes to the task runner, and the key of the handler in the worker. */
export const PDF_MERGE_KIND = 'pdf.merge';

export const MERGED_SUFFIX = '-merged';

export const mergePdfsInputSchema = z.object({
	/** Folder to save in; null saves the result next to the first PDF. */
	outputDir: z.string().nullable(),
	/** The PDFs to merge, in the order they appear in the result. */
	paths: z.array(z.string()).min(2),
});
export type MergePdfsInput = z.output<typeof mergePdfsInputSchema>;

/** The kind the main process passes to the task runner for splitting. */
export const PDF_SPLIT_KIND = 'pdf.split';

export const SPLIT_SUFFIX = '-part';

/** A range of pages, 1-based and inclusive on both ends. */
export const pageRangeSchema = z.object({ from: z.int().min(1), to: z.int().min(1) });
export type PageRange = z.output<typeof pageRangeSchema>;

export const splitPdfInputSchema = z.object({
	/** Folder to save in; null saves the parts next to the original. */
	outputDir: z.string().nullable(),
	path: z.string(),
	/** One file is made per range, in this order. */
	ranges: z.array(pageRangeSchema).min(1),
});
export type SplitPdfInput = z.output<typeof splitPdfInputSchema>;

/** The kind the main process passes to the task runner for compressing. */
export const PDF_COMPRESS_KIND = 'pdf.compress';

export const COMPRESSED_SUFFIX = '-compressed';

export const compressPdfsInputSchema = z.object({
	/** Folder to save in; null saves each result next to its original. */
	outputDir: z.string().nullable(),
	paths: z.array(z.string()).min(1),
	quality: z.int().min(1).max(100),
});
export type CompressPdfsInput = z.output<typeof compressPdfsInputSchema>;
