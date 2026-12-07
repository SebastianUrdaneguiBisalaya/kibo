// Light on purpose: the main process, the preload and `@kibo/ipc` import this file without loading sharp or svgo.
import { z } from 'zod';

/** The kind the main process passes to the task runner, and the key of the handler in the worker. */
export const IMAGE_COMPRESS_KIND = 'image.compress';

/** The formats that can be compressed; the UI offers them in its file dialog. */
export const IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif', '.svg'] as const;

export const COMPRESSED_SUFFIX = '-compressed';

export const compressImagesInputSchema = z.object({
	/** Folder to save in; null saves each result next to its original. */
	outputDir: z.string().nullable(),
	paths: z.array(z.string()).min(1),
	quality: z.int().min(1).max(100),
});
export type CompressImagesInput = z.output<typeof compressImagesInputSchema>;

/** The kind the main process passes to the task runner for converting and resizing. */
export const IMAGE_CONVERT_KIND = 'image.convert';

/** The images that can be converted. */
export const CONVERTIBLE_EXTENSIONS: readonly string[] = ['.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif'];

export const TARGET_FORMATS = ['png', 'jpg', 'webp', 'avif', 'gif'] as const;
export type TargetFormat = (typeof TARGET_FORMATS)[number];

/** What the user can choose: a format, or keeping each image's own to only resize it. */
export const CONVERT_CHOICES = ['original', 'png', 'jpg', 'webp', 'avif'] as const;
export type ConvertChoice = (typeof CONVERT_CHOICES)[number];

export const convertImagesInputSchema = z.object({
	format: z.enum(CONVERT_CHOICES),
	/** Longest side of the results in pixels; null keeps the size. */
	maxSide: z.int().min(1).max(20_000).nullable(),
	/** Folder to save in; null saves each result next to its original. */
	outputDir: z.string().nullable(),
	paths: z.array(z.string()).min(1),
});
export type ConvertImagesInput = z.output<typeof convertImagesInputSchema>;
