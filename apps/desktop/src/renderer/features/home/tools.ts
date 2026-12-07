import { acceptsFiles, type FileRule } from '@kibo/core';
import type { MessageKey } from '@kibo/i18n';
import { CONVERTIBLE_EXTENSIONS, IMAGE_EXTENSIONS } from '@kibo/image/contract';
import { OFFICE_EXTENSIONS } from '@kibo/office/contract';
import { PDF_IMAGE_EXTENSIONS } from '@kibo/pdf/contract';

/** The groups the tools are shown in, in order. */
export const TOOL_GROUPS = ['documents', 'images', 'pdf'] as const;

export type Tool = FileRule & {
	group: (typeof TOOL_GROUPS)[number];
	description: MessageKey;
	id: 'word' | 'powerpoint' | 'compressImages' | 'convertImages' | 'imagesToPdf' | 'compressPdf' | 'pdfToImages' | 'merge' | 'organize' | 'split' | 'stamp' | 'protect' | 'unlock';
	name: MessageKey;
	/** The short "from → to" shown on its tile. */
	route: string;
};

const PDF = ['.pdf'];

export const TOOLS: readonly Tool[] = [
	{ description: 'tools.wordHint', extensions: OFFICE_EXTENSIONS.filter(extension => extension.startsWith('.doc')), group: 'documents', id: 'word', name: 'tools.word', route: 'DOC → PDF' },
	{
		description: 'tools.powerpointHint',
		extensions: OFFICE_EXTENSIONS.filter(extension => extension.startsWith('.ppt')),
		group: 'documents',
		id: 'powerpoint',
		name: 'tools.powerpoint',
		route: 'PPT → PDF',
	},
	{ description: 'tools.compressImagesHint', extensions: IMAGE_EXTENSIONS, group: 'images', id: 'compressImages', name: 'tools.compressImages', route: 'IMG → −KB' },
	{ description: 'tools.convertImagesHint', extensions: CONVERTIBLE_EXTENSIONS, group: 'images', id: 'convertImages', name: 'tools.convertImages', route: 'IMG → IMG' },
	{ description: 'tools.imagesToPdfHint', extensions: PDF_IMAGE_EXTENSIONS, group: 'images', id: 'imagesToPdf', name: 'tools.imagesToPdf', route: 'IMG → PDF' },
	{ description: 'tools.compressPdfHint', extensions: PDF, group: 'pdf', id: 'compressPdf', name: 'tools.compressPdf', route: 'PDF → −KB' },
	{ description: 'tools.pdfToImagesHint', extensions: PDF, group: 'pdf', id: 'pdfToImages', name: 'tools.pdfToImages', route: 'PDF → IMG' },
	{ description: 'tools.mergeHint', extensions: PDF, group: 'pdf', id: 'merge', minimum: 2, name: 'tools.merge', route: 'PDF+ → PDF' },
	{ description: 'tools.organizeHint', extensions: PDF, group: 'pdf', id: 'organize', maximum: 1, name: 'tools.organize', route: 'PDF → ↻' },
	{ description: 'tools.splitHint', extensions: PDF, group: 'pdf', id: 'split', maximum: 1, name: 'tools.split', route: 'PDF → 1·2·3' },
	{ description: 'tools.stampHint', extensions: PDF, group: 'pdf', id: 'stamp', name: 'tools.stamp', route: 'PDF → #' },
	{ description: 'tools.protectHint', extensions: PDF, group: 'pdf', id: 'protect', name: 'tools.protect', route: 'PDF → ***' },
	{ description: 'tools.unlockHint', extensions: PDF, group: 'pdf', id: 'unlock', name: 'tools.unlock', route: '*** → PDF' },
];

/** Every extension some tool works with, as the file dialog wants them (without the dot). */
export const dialogExtensions = (tools: readonly Tool[]): string[] => [...new Set(tools.flatMap(tool => tool.extensions.map(extension => extension.slice(1))))];

/** True when some tool works with this one file. */
export const isSupported = (path: string): boolean => TOOLS.some(tool => acceptsFiles({ extensions: tool.extensions }, [path]));
