// Light on purpose: the main process, the preload and `@kibo/ipc` import this file without loading the PDF library.
import { z } from 'zod';

/** The kind the main process passes to the task runner, and the key of the handler in the worker. */
export const PDF_MERGE_KIND = 'pdf.merge';

export const MERGED_SUFFIX = '-merged';

/** A page of a PDF, 1-based. */
export const mergePageSchema = z.object({ page: z.int().min(1), path: z.string() });
export type MergePage = z.output<typeof mergePageSchema>;

export const mergePdfsInputSchema = z.object({
	/** Folder to save in; null saves the result next to the PDF of the first page. */
	outputDir: z.string().nullable(),
	/** The pages of the result, in order. */
	pages: z.array(mergePageSchema).min(1),
});
export type MergePdfsInput = z.output<typeof mergePdfsInputSchema>;

/** The kind the main process passes to the task runner for splitting. */
export const PDF_SPLIT_KIND = 'pdf.split';

export const SPLIT_SUFFIX = '-part';

/** A range of pages, 1-based and inclusive on both ends. */
export const pageRangeSchema = z.object({ from: z.int().min(1), to: z.int().min(1) });
export type PageRange = z.output<typeof pageRangeSchema>;

/** True when the range is made of whole pages of a PDF with `pages` pages, and is not backwards. */
export const isValidRange = ({ from, to }: PageRange, pages: number): boolean => Number.isInteger(from) && Number.isInteger(to) && from >= 1 && from <= to && to <= pages;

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

/** The kind the main process passes to the task runner for making a PDF out of images. */
export const PDF_FROM_IMAGES_KIND = 'pdf.fromImages';

/** The images a PDF can be made of. */
export const PDF_IMAGE_EXTENSIONS: readonly string[] = ['.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif'];

export const pdfFromImagesInputSchema = z.object({
	/** Folder to save in; null saves the result next to the first image. */
	outputDir: z.string().nullable(),
	/** The images, in the order of the pages. */
	paths: z.array(z.string()).min(1),
});
export type PdfFromImagesInput = z.output<typeof pdfFromImagesInputSchema>;

/** The kind the main process passes to the task runner for saving pages as images. */
export const PDF_TO_IMAGES_KIND = 'pdf.toImages';

export const PAGE_IMAGE_FORMATS = ['jpg', 'png'] as const;
export type PageImageFormat = (typeof PAGE_IMAGE_FORMATS)[number];

/** Pixels per inch for each resolution the user can choose. */
export const PAGE_IMAGE_DPI = { high: 300, medium: 150, screen: 96 } as const;
export const PAGE_IMAGE_RESOLUTIONS = ['screen', 'medium', 'high'] as const;
export type PageImageResolution = (typeof PAGE_IMAGE_RESOLUTIONS)[number];

export const pdfToImagesInputSchema = z.object({
	format: z.enum(PAGE_IMAGE_FORMATS),
	/** Folder to save in; null saves the images next to their PDF. */
	outputDir: z.string().nullable(),
	paths: z.array(z.string()).min(1),
	resolution: z.enum(PAGE_IMAGE_RESOLUTIONS),
});
export type PdfToImagesInput = z.output<typeof pdfToImagesInputSchema>;

/** The kind the main process passes to the task runner for organizing pages. */
export const PDF_ORGANIZE_KIND = 'pdf.organize';

/** Quarter turns, clockwise, added to the rotation a page already has. */
export const ROTATIONS = [0, 90, 180, 270] as const;
export type Rotation = (typeof ROTATIONS)[number];

export const organizePdfInputSchema = z.object({
	/** True when the pages are a selection taken out of the PDF, which only changes the name of the result. */
	extract: z.boolean(),
	/** Folder to save in; null saves the result next to the original. */
	outputDir: z.string().nullable(),
	/** The pages of the result, in order, 1-based. */
	pages: z.array(z.object({ page: z.int().min(1), rotate: z.literal(ROTATIONS) })).min(1),
	path: z.string(),
});
export type OrganizePdfInput = z.output<typeof organizePdfInputSchema>;

/** The kind the main process passes to the task runner for stamping. */
export const PDF_STAMP_KIND = 'pdf.stamp';

export const WATERMARK_POSITIONS = ['center', 'top', 'bottom'] as const;
export type WatermarkPosition = (typeof WATERMARK_POSITIONS)[number];

/** Percentages offered for the watermark. */
export const WATERMARK_OPACITIES = ['15', '30', '60'] as const;

export const NUMBER_POSITIONS = ['bottomCenter', 'bottomRight', 'topRight'] as const;
export type NumberPosition = (typeof NUMBER_POSITIONS)[number];

export const watermarkSchema = z.object({
	opacity: z.number().min(1).max(100),
	/** `center` runs along the diagonal. */
	position: z.enum(WATERMARK_POSITIONS),
	text: z.string().trim().min(1).max(100),
});
export type Watermark = z.output<typeof watermarkSchema>;

export const stampPdfsInputSchema = z.object({
	numbers: z.enum(NUMBER_POSITIONS).nullable(),
	/** Folder to save in; null saves each result next to its original. */
	outputDir: z.string().nullable(),
	paths: z.array(z.string()).min(1),
	watermark: watermarkSchema.nullable(),
});
export type StampPdfsInput = z.output<typeof stampPdfsInputSchema>;

/** The kinds the main process passes to the task runner for adding and removing a password. */
export const PDF_PROTECT_KIND = 'pdf.protect';
export const PDF_UNLOCK_KIND = 'pdf.unlock';

/** The longest password AES-256 PDFs take. */
export const PASSWORD_MAX_LENGTH = 127;

export const passwordPdfsInputSchema = z.object({
	/** Folder to save in; null saves each result next to its original. */
	outputDir: z.string().nullable(),
	/** Only travels to the task that uses it: it is never saved or logged. */
	password: z.string().min(1).max(PASSWORD_MAX_LENGTH),
	paths: z.array(z.string()).min(1),
});
export type PasswordPdfsInput = z.output<typeof passwordPdfsInputSchema>;
