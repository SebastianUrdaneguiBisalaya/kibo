// Light on purpose: the main process, the preload and `@kibo/ipc` import this file.
import { z } from 'zod';

/** The kind the main process passes to the task runner, and the key of the handler in the worker. */
export const OFFICE_CONVERT_KIND = 'office.convert';

/** Word and PowerPoint, the formats that can be converted; the UI offers them in its file dialog. */
export const OFFICE_EXTENSIONS = ['.doc', '.docx', '.ppt', '.pptx'] as const;

/** What the renderer may ask for. */
export const convertToPdfInputSchema = z.object({
	/** Folder to save in; null saves each PDF next to its original. */
	outputDir: z.string().nullable(),
	paths: z.array(z.string()).min(1),
});
export type ConvertToPdfInput = z.output<typeof convertToPdfInputSchema>;

/** What the worker receives: the main process adds the program and the temporary folder, never the renderer. */
export const convertToPdfTaskInputSchema = convertToPdfInputSchema.extend({
	/** LibreOffice's `soffice`. */
	binary: z.string().min(1),
	tempDir: z.string().min(1),
});
