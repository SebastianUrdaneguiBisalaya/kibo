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

/** At most this many thumbnails per request; the UI asks for more as the user scrolls. */
export const THUMBNAIL_BATCH = 20;

/** The longest side of a thumbnail, in pixels. */
export const THUMBNAIL_SIZE = 240;

export const thumbnailsInputSchema = z.object({
	/** PDF pages to draw, 1-based; an image has just page 1. */
	pages: z.array(z.int().min(1)).min(1).max(THUMBNAIL_BATCH),
	path: z.string(),
});
export type ThumbnailsInput = z.output<typeof thumbnailsInputSchema>;

/** A small picture of a page, as a data URL. Pages that do not exist get none. */
export const thumbnailSchema = z.object({ dataUrl: z.string(), page: z.int().min(1) });
export type Thumbnail = z.output<typeof thumbnailSchema>;
