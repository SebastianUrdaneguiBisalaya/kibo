import { stat } from 'node:fs/promises';
import type { AllowedPaths } from './allowed-paths';

/**
 * Allows the files dropped on the window, like files picked in a dialog, and returns them. Folders and paths that are
 * not files are left out.
 */
export const allowDroppedFiles = async (allowed: AllowedPaths, paths: string[]): Promise<string[]> => {
	const checked = await Promise.all(
		paths.map(async file => {
			const isFile = await stat(file).then(
				info => info.isFile(),
				() => false
			);
			return isFile ? file : null;
		})
	);
	const files = checked.filter(file => file !== null);
	for (const file of files) allowed.allowFile(file);
	return files;
};
