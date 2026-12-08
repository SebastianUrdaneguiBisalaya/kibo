import type { MessageKey } from '@kibo/i18n';

type AppTool = {
	description: MessageKey;
	name: MessageKey;
	route: string;
};

/** The tools the app shows on its home screen, grouped as it groups them. */
export const APP_TOOLS: readonly { group: MessageKey; tools: readonly AppTool[] }[] = [
	{
		group: 'groups.documents',
		tools: [
			{ description: 'tools.wordHint', name: 'tools.word', route: 'DOC → PDF' },
			{ description: 'tools.powerpointHint', name: 'tools.powerpoint', route: 'PPT → PDF' },
		],
	},
	{
		group: 'groups.images',
		tools: [
			{ description: 'tools.compressImagesHint', name: 'tools.compressImages', route: 'IMG → −KB' },
			{ description: 'tools.convertImagesHint', name: 'tools.convertImages', route: 'IMG → IMG' },
			{ description: 'tools.imagesToPdfHint', name: 'tools.imagesToPdf', route: 'IMG → PDF' },
		],
	},
	{
		group: 'groups.pdf',
		tools: [
			{ description: 'tools.compressPdfHint', name: 'tools.compressPdf', route: 'PDF → −KB' },
			{ description: 'tools.pdfToImagesHint', name: 'tools.pdfToImages', route: 'PDF → IMG' },
			{ description: 'tools.mergeHint', name: 'tools.merge', route: 'PDF+ → PDF' },
			{ description: 'tools.organizeHint', name: 'tools.organize', route: 'PDF → ↻' },
			{ description: 'tools.splitHint', name: 'tools.split', route: 'PDF → 1·2·3' },
			{ description: 'tools.stampHint', name: 'tools.stamp', route: 'PDF → #' },
			{ description: 'tools.protectHint', name: 'tools.protect', route: 'PDF → ***' },
			{ description: 'tools.unlockHint', name: 'tools.unlock', route: '*** → PDF' },
		],
	},
];
