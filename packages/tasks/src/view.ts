// Node-free: the renderer uses it to follow tasks from their events.
import type { FileProgress, OutputFile, TaskEvent } from './messages';

export type FinishedTask = Omit<Extract<TaskEvent, { type: 'finished' }>, 'taskId' | 'type'>;

/** What is known of a task from its events. */
export type TaskView = {
	/** By input file; a file that is not here is waiting. */
	files: Readonly<Record<string, FileProgress>>;
	/** Null while it is queued or running. */
	finished: FinishedTask | null;
};

export const EMPTY_TASK: TaskView = { files: {}, finished: null };

/** The task after `event`. */
export const applyTaskEvent = (task: TaskView, event: TaskEvent): TaskView => {
	if (event.type === 'progress') {
		const { file, state, step } = event;
		return { ...task, files: { ...task.files, [file]: { file, state, step } } };
	}
	const { error, issues, outputs, status } = event;
	return { ...task, finished: { error, issues, outputs, status } };
};

/** How far a file is, from 0 to 100; null while it works without steps to count. */
export const filePercent = (progress: FileProgress | undefined): number | null => {
	if (progress === undefined) return 0;
	if (progress.state !== 'working') return 100;
	return progress.step === null ? null : Math.round((progress.step.done * 100) / progress.step.total);
};

/** The sizes of everything a task read and wrote, and the percentage saved (0 when the result is not smaller). */
export const totalSizes = (outputs: OutputFile[]): { inputBytes: number; outputBytes: number; savedPercent: number } => {
	const inputBytes = outputs.reduce((total, output) => total + output.inputBytes, 0);
	const outputBytes = outputs.reduce((total, output) => total + output.outputBytes, 0);
	return { inputBytes, outputBytes, savedPercent: inputBytes === 0 ? 0 : Math.max(0, Math.round(((inputBytes - outputBytes) * 100) / inputBytes)) };
};
