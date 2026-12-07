import type { TaskHandler } from '@kibo/tasks';

/**
 * The task kinds the worker can run. Each tool registers its own here when it is added (for example `image.compress`),
 * keyed by the same kind its IPC handler passes to the task runner.
 */
export const handlers: Record<string, TaskHandler> = {};
