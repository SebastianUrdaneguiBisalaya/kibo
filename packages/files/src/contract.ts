// Light on purpose: the preload and `@kibo/ipc` import this file without loading Node APIs.
import { z } from 'zod';

export const fileInfoSchema = z.object({
	bytes: z.int().nonnegative(),
	name: z.string(),
	/** Pages of a PDF; null for other files, and for a PDF that cannot be read (corrupt or password protected). */
	pages: z.int().nonnegative().nullable(),
	path: z.string(),
});
export type FileInfo = z.output<typeof fileInfoSchema>;
