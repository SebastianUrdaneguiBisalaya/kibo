import type { Issue, Result } from '@kibo/core';
import { useState } from 'react';
import { useFiles } from '../stores/files-store';

/**
 * Starts a task and, when it was accepted, clears the chosen files and calls `onStarted`. `issue` says why it was not.
 */
export const useStartTask = (onStarted: () => void) => {
	const clear = useFiles(state => state.clear);
	const [issue, setIssue] = useState<Issue | null>(null);
	const [starting, setStarting] = useState(false);

	const start = async (run: () => Promise<Result<{ taskId: string }>>) => {
		setStarting(true);
		const result = await run();
		setStarting(false);
		if (!result.ok) return setIssue(result.error.issues[0] ?? null);
		clear();
		onStarted();
	};

	return { issue, start, starting };
};
