import { compressImagesTask, IMAGE_COMPRESS_KIND } from '@kibo/image';
import type { TaskHandler } from '@kibo/tasks';

/**
 * The task kinds the worker can run. Each tool registers its own here, keyed by the same kind its IPC handler passes
 * to the task runner.
 */
export const handlers: Record<string, TaskHandler> = {
	[IMAGE_COMPRESS_KIND]: compressImagesTask,
};
