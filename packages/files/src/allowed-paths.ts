import path from 'node:path';

/** The files and folders the user picked (native dialogs): the only paths the main process accepts from the renderer. */
export type AllowedPaths = {
	allowFile: (filePath: string) => void;
	allowFolder: (folderPath: string) => void;
	/** True for a file the user picked, or any file inside a folder the user picked. */
	isAllowedFile: (filePath: string) => boolean;
	/** True only for a folder the user picked. */
	isAllowedFolder: (folderPath: string) => boolean;
};

export const createAllowedPaths = (): AllowedPaths => {
	const files = new Set<string>();
	const folders = new Set<string>();
	return {
		allowFile: filePath => void files.add(path.resolve(filePath)),
		allowFolder: folderPath => void folders.add(path.resolve(folderPath)),
		isAllowedFile: filePath => {
			const resolved = path.resolve(filePath);
			return files.has(resolved) || [...folders].some(folder => resolved.startsWith(`${folder}${path.sep}`));
		},
		isAllowedFolder: folderPath => folders.has(path.resolve(folderPath)),
	};
};

/** The paths among `files` and `folder` that the user did not pick, so a request can be refused before any work starts. */
export const disallowedPaths = (allowed: AllowedPaths, { files, folder }: { files: readonly string[]; folder: string | null }): string[] => [
	...files.filter(filePath => !allowed.isAllowedFile(filePath)),
	...(folder !== null && !allowed.isAllowedFolder(folder) ? [folder] : []),
];
