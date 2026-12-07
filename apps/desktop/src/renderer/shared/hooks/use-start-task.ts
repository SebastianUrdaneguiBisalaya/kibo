import type { Issue, Result } from '@kibo/core';
import { useState } from 'react';
import { type TaskDetails, useTasks } from '../../features/tasks/tasks-store';
import { useFiles } from '../stores/files-store';

/**
 * Starts a task and, when it was accepted, puts it in the queue, clears the chosen files and calls `onStarted`. `issue`
 * says why it was not.
 */
export const useStartTask = (onStarted?: () => void) => {
	const add = useTasks(state => state.add);
	const clear = useFiles(state => state.clear);
	const [issue, setIssue] = useState<Issue | null>(null);
	const [starting, setStarting] = useState(false);

	const start = async (details: TaskDetails, run: () => Promise<Result<{ taskId: string }>>) => {
		setStarting(true);
		const result = await run();
		setStarting(false);
		if (!result.ok) return setIssue(result.error.issues[0] ?? null);
		add(result.value.taskId, details);
		clear();
		onStarted?.();
	};

	return { issue, start, starting };
};
