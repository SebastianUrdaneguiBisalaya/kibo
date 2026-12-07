// Light on purpose: the preload and `@kibo/ipc` import this file without loading the download or extraction code.
import { z } from 'zod';

export const COMPONENT_IDS = ['libreoffice'] as const;
export const componentIdSchema = z.enum(COMPONENT_IDS);
export type ComponentId = z.output<typeof componentIdSchema>;

export const componentStatusSchema = z.object({
	/** Bytes to download to install it; 0 where it is not supported. */
	downloadBytes: z.int().nonnegative(),
	id: componentIdSchema,
	/** Disk space it takes once installed by Kibo; null where it has not been measured. */
	installedBytes: z.int().positive().nullable(),
	/** Whose program is used when installed: the one already on the system, or the one Kibo downloaded; null otherwise. */
	source: z.enum(['kibo', 'system']).nullable(),
	/** `unsupported` means it is not installed and there is no download for this system. */
	state: z.enum(['installed', 'installing', 'notInstalled', 'unsupported']),
	/** The version Kibo downloads; a system install may be another one. */
	version: z.string(),
});
export type ComponentStatus = z.output<typeof componentStatusSchema>;

export const componentProgressSchema = z.object({
	id: componentIdSchema,
	/** `download` reports bytes; `extract` has no steps, so both numbers are the download size. */
	phase: z.enum(['download', 'extract']),
	receivedBytes: z.int().nonnegative(),
	totalBytes: z.int().nonnegative(),
});
export type ComponentProgress = z.output<typeof componentProgressSchema>;
