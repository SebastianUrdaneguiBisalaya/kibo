import { Button } from '@kibo/ui/components/button';
import { FieldError } from '@kibo/ui/components/field';
import { formatBytes } from '../../shared/format/format-bytes';
import { useLocale } from '../../shared/hooks/use-locale';
import { useTranslate } from '../../shared/hooks/use-translate';
import { useTranslateIssue } from '../../shared/hooks/use-translate-issue';
import { useFiles } from '../../shared/stores/files-store';
import { useSettings } from '../../shared/stores/settings-store';
import { DropZone } from './drop-zone';
import { FileList } from './file-list';
import { ToolGrid } from './tool-grid';

/** The first screen: choose files, then a tool that works with them. */
export const HomeScreen = () => {
	const name = useSettings(state => state.settings?.name ?? '');
	const files = useFiles(state => state.files);
	const clear = useFiles(state => state.clear);
	const issue = useFiles(state => state.issue);
	const locale = useLocale();
	const t = useTranslate();
	const translateIssue = useTranslateIssue();
	const total = formatBytes(
		files.reduce((bytes, file) => bytes + file.bytes, 0),
		locale
	);

	return (
		<div className='flex flex-col gap-7'>
			{files.length === 0 ? (
				<h1 className='max-w-2xl font-heading text-4xl font-medium tracking-tight'>{t('shell.greeting', { name })}</h1>
			) : (
				<div className='flex items-end justify-between'>
					<h1 className='font-heading text-3xl font-medium tracking-tight'>{`${t(files.length === 1 ? 'home.oneFile' : 'home.manyFiles', { count: files.length })} · ${total}`}</h1>
					<Button onClick={clear} variant='link'>
						{t('home.removeAll')}
					</Button>
				</div>
			)}
			<DropZone />
			{issue !== null && <FieldError>{translateIssue(issue)}</FieldError>}
			{files.length > 0 && <FileList />}
			<ToolGrid />
		</div>
	);
};
