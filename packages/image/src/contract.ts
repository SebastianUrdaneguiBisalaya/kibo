// Light on purpose: the main process, the preload and `@kibo/ipc` import this file without loading sharp or svgo.
import { z } from 'zod';

/** The kind the main process passes to the task runner, and the key of the handler in the worker. */
export const IMAGE_COMPRESS_KIND = 'image.compress';

export const COMPRESSED_SUFFIX = '-compressed';

export const compressImagesInputSchema = z.object({
	/** Folder to save in; null saves each result next to its original. */
	outputDir: z.string().nullable(),
	paths: z.array(z.string()).min(1),
	quality: z.int().min(1).max(100),
});
export type CompressImagesInput = z.output<typeof compressImagesInputSchema>;
