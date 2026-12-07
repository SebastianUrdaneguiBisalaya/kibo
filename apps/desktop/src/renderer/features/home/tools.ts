import { acceptsFiles, type FileRule } from '@kibo/core';
import type { MessageKey } from '@kibo/i18n';
import { IMAGE_EXTENSIONS } from '@kibo/image/contract';
import { OFFICE_EXTENSIONS } from '@kibo/office/contract';

export type Tool = FileRule & {
	description: MessageKey;
	id: 'word' | 'powerpoint' | 'compressImages' | 'compressPdf' | 'merge' | 'split';
	name: MessageKey;
	/** The short "from → to" shown on its tile. */
	route: string;
};

const PDF = ['.pdf'];

export const TOOLS: readonly Tool[] = [
	{ description: 'tools.wordHint', extensions: OFFICE_EXTENSIONS.filter(extension => extension.startsWith('.doc')), id: 'word', name: 'tools.word', route: 'DOC → PDF' },
	{ description: 'tools.powerpointHint', extensions: OFFICE_EXTENSIONS.filter(extension => extension.startsWith('.ppt')), id: 'powerpoint', name: 'tools.powerpoint', route: 'PPT → PDF' },
	{ description: 'tools.compressImagesHint', extensions: IMAGE_EXTENSIONS, id: 'compressImages', name: 'tools.compressImages', route: 'IMG → −KB' },
	{ description: 'tools.compressPdfHint', extensions: PDF, id: 'compressPdf', name: 'tools.compressPdf', route: 'PDF → −KB' },
	{ description: 'tools.mergeHint', extensions: PDF, id: 'merge', minimum: 2, name: 'tools.merge', route: 'PDF+ → PDF' },
	{ description: 'tools.splitHint', extensions: PDF, id: 'split', maximum: 1, name: 'tools.split', route: 'PDF → 1·2·3' },
];

/** Every extension some tool works with, as the file dialog wants them (without the dot). */
export const dialogExtensions = (tools: readonly Tool[]): string[] => [...new Set(tools.flatMap(tool => tool.extensions.map(extension => extension.slice(1))))];

/** True when some tool works with this one file. */
export const isSupported = (path: string): boolean => TOOLS.some(tool => acceptsFiles({ extensions: tool.extensions }, [path]));
