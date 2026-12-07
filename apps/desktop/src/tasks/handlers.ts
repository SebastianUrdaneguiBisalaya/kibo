import { compressImagesTask, convertImagesTask, IMAGE_COMPRESS_KIND, IMAGE_CONVERT_KIND } from '@kibo/image';
import { convertToPdfTask, OFFICE_CONVERT_KIND } from '@kibo/office';
import {
	compressPdfsTask,
	mergePdfsTask,
	organizePdfTask,
	PDF_COMPRESS_KIND,
	PDF_FROM_IMAGES_KIND,
	PDF_MERGE_KIND,
	PDF_ORGANIZE_KIND,
	PDF_PROTECT_KIND,
	PDF_SPLIT_KIND,
	PDF_STAMP_KIND,
	PDF_TO_IMAGES_KIND,
	PDF_UNLOCK_KIND,
	pdfFromImagesTask,
	pdfToImagesTask,
	protectPdfsTask,
	splitPdfTask,
	stampPdfsTask,
	unlockPdfsTask,
} from '@kibo/pdf';
import type { TaskHandler } from '@kibo/tasks';

/**
 * The task kinds the worker can run. Each tool registers its own here, keyed by the same kind its IPC handler passes
 * to the task runner.
 */
export const handlers: Record<string, TaskHandler> = {
	[IMAGE_COMPRESS_KIND]: compressImagesTask,
	[IMAGE_CONVERT_KIND]: convertImagesTask,
	[OFFICE_CONVERT_KIND]: convertToPdfTask,
	[PDF_COMPRESS_KIND]: compressPdfsTask,
	[PDF_FROM_IMAGES_KIND]: pdfFromImagesTask,
	[PDF_MERGE_KIND]: mergePdfsTask,
	[PDF_ORGANIZE_KIND]: organizePdfTask,
	[PDF_PROTECT_KIND]: protectPdfsTask,
	[PDF_SPLIT_KIND]: splitPdfTask,
	[PDF_STAMP_KIND]: stampPdfsTask,
	[PDF_TO_IMAGES_KIND]: pdfToImagesTask,
	[PDF_UNLOCK_KIND]: unlockPdfsTask,
};
