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
