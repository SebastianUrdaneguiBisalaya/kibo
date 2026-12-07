import type { AllowedPaths } from '@kibo/files';
import { BrowserWindow, dialog, type OpenDialogOptions } from 'electron';

const show = (options: OpenDialogOptions) => {
	const window = BrowserWindow.getFocusedWindow();
	return window === null ? dialog.showOpenDialog(options) : dialog.showOpenDialog(window, options);
};

/** Native file dialog. The files picked become the only ones tasks may read. Empty when the user cancels. */
export const pickFiles = async (allowed: AllowedPaths, { extensions, multiple }: { extensions: string[]; multiple: boolean }): Promise<string[]> => {
	const result = await show({
		filters: extensions.length === 0 ? [] : [{ extensions, name: 'Files' }],
		properties: multiple ? ['openFile', 'multiSelections'] : ['openFile'],
	});
	if (result.canceled) return [];
	for (const filePath of result.filePaths) allowed.allowFile(filePath);
	return result.filePaths;
};

/** Native folder dialog for choosing where results are saved; null when the user cancels. */
export const pickFolder = async (allowed: AllowedPaths): Promise<string | null> => {
	const result = await show({ properties: ['openDirectory', 'createDirectory'] });
	const [folder] = result.filePaths;
	if (result.canceled || folder === undefined) return null;
	allowed.allowFolder(folder);
	return folder;
};
