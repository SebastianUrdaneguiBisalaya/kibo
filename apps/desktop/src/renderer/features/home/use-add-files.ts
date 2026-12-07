import { toast } from '@kibo/ui/components/toast';
import { useTranslate } from '../../shared/hooks/use-translate';
import { useFiles } from '../../shared/stores/files-store';
import { dialogExtensions, isSupported, TOOLS, type Tool } from './tools';

/** The two ways of choosing files: the native dialog and a drop. Files no tool works with are left out and reported. */
export const useAddFiles = () => {
	const add = useFiles(state => state.add);
	const report = useFiles(state => state.report);
	const t = useTranslate();

	const addSupported = async (paths: string[]) => {
		const supported = paths.filter(isSupported);
		report(supported.length < paths.length ? { detail: 'No tool works with these files', field: null, key: 'file.unsupported', params: {} } : null);
		if (supported.length === 0) return;
		const id = toast.add({ title: t('files.adding'), type: 'loading' });
		await add(supported);
		// The files show in the list, so a lasting notice would only cover the buttons below it.
		toast.close(id);
	};

	return {
		drop: async (files: File[]) => {
			const result = await window.desktop.files.drop(files);
			if (result.ok) await addSupported(result.value.paths);
			else report(result.error.issues[0] ?? null);
		},
		pick: async (tools: readonly Tool[] = TOOLS) => {
			const result = await window.desktop.files.pickFiles({ extensions: dialogExtensions(tools), multiple: true });
			if (result.ok) await addSupported(result.value.paths);
			else report(result.error.issues[0] ?? null);
		},
	};
};
