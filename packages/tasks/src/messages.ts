import { domainErrorSchema, issueSchema, type JsonValue } from '@kibo/core';
import { z } from 'zod';

/** A file a task created; `inputBytes` is the total size of `inputs` (several when merging). */
export const outputFileSchema = z.object({
	inputBytes: z.int().nonnegative(),
	inputs: z.array(z.string()),
	outputBytes: z.int().nonnegative(),
	path: z.string(),
});
export type OutputFile = z.output<typeof outputFileSchema>;

/**
 * What a finished task produced: the files it created, and the problems with the files it could not process (a task
 * over many files keeps going when one fails).
 */
export const taskOutputSchema = z.object({ issues: z.array(issueSchema), outputs: z.array(outputFileSchema) });
export type TaskOutput = z.output<typeof taskOutputSchema>;

/** Main process → worker: which task to run and its (already validated) input. */
export const taskRequestSchema = z.object({ input: z.json(), kind: z.string().min(1) });
export type TaskRequest = { input: JsonValue; kind: string };

/** Worker → main process. */
export const workerMessageSchema = z.discriminatedUnion('type', [
	z.object({ done: z.number().int().nonnegative(), total: z.number().int().positive(), type: z.literal('progress') }),
	z.object({ issues: z.array(issueSchema), outputs: z.array(outputFileSchema), type: z.literal('done') }),
	z.object({ error: domainErrorSchema, type: z.literal('failed') }),
]);
export type WorkerMessage = z.output<typeof workerMessageSchema>;

export const TASK_STATUSES = ['done', 'failed', 'cancelled'] as const;

/** Main process → renderer: how a task is going and how it ended. */
export const taskEventSchema = z.discriminatedUnion('type', [
	z.object({ done: z.number().int().nonnegative(), taskId: z.string(), total: z.number().int().positive(), type: z.literal('progress') }),
	z.object({ error: domainErrorSchema.nullable(), issues: z.array(issueSchema), outputs: z.array(outputFileSchema), status: z.enum(TASK_STATUSES), taskId: z.string(), type: z.literal('finished') }),
]);
export type TaskEvent = z.output<typeof taskEventSchema>;
