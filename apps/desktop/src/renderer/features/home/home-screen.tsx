import { acceptsFiles } from '@kibo/core';
import { Button } from '@kibo/ui/components/button';
import { FieldError } from '@kibo/ui/components/field';
import { useState } from 'react';
import { formatBytes } from '../../shared/format/format-bytes';
import { useLocale } from '../../shared/hooks/use-locale';
import { useTranslate } from '../../shared/hooks/use-translate';
import { useTranslateIssue } from '../../shared/hooks/use-translate-issue';
import { useFiles } from '../../shared/stores/files-store';
import { useSettings } from '../../shared/stores/settings-store';
import { ToolOptions } from '../options/tool-options';
import { ImagesEditor } from '../pdf-editor/images-editor';
import { MergeEditor } from '../pdf-editor/merge-editor';
import { OrganizeEditor } from '../pdf-editor/organize-editor';
import { SplitEditor } from '../pdf-editor/split-editor';
import { DropZone } from './drop-zone';
import { FileList } from './file-list';
import { ToolGrid } from './tool-grid';
import { TOOLS, type Tool } from './tools';

/** The first screen: choose files, then a tool that works with them. */
export const HomeScreen = () => {
	const name = useSettings(state => state.settings?.name ?? '');
	const files = useFiles(state => state.files);
	const clear = useFiles(state => state.clear);
	const issue = useFiles(state => state.issue);
	const locale = useLocale();
	const t = useTranslate();
	const translateIssue = useTranslateIssue();
	const [chosen, setChosen] = useState<Tool['id'] | null>(null);
	const paths = files.map(file => file.path);
	const fitting = TOOLS.filter(tool => acceptsFiles(tool, paths));
	// The only tool that works is selected without asking.
	const selected = (fitting.find(tool => tool.id === chosen) ?? (fitting.length === 1 ? fitting[0] : undefined))?.id ?? null;
	const total = formatBytes(
		files.reduce((bytes, file) => bytes + file.bytes, 0),
		locale
	);

	// Tools that work on pages need room for them, so they take over the screen.
	const back = () => setChosen(null);
	const [first] = files;
	if (selected === 'imagesToPdf') return <ImagesEditor files={files} onBack={back} onStarted={back} />;
	if (selected === 'merge') return <MergeEditor files={files} onBack={back} onStarted={back} />;
	if (selected === 'organize') return first === undefined ? null : <OrganizeEditor file={first} onBack={back} onStarted={back} />;
	if (selected === 'split') return first === undefined ? null : <SplitEditor file={first} onBack={back} onStarted={back} />;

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
			{/* Before the tools, so starting needs no scrolling. */}
			{selected !== null && <ToolOptions key={selected} tool={selected} />}
			<ToolGrid onSelect={setChosen} selected={selected} />
		</div>
	);
};
