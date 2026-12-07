import { type FinishedTask, totalSizes } from '@kibo/tasks';
import { Button } from '@kibo/ui/components/button';
import { FolderIcon } from 'lucide-react';
import { fileName } from '../../shared/format/file-name';
import { formatBytes } from '../../shared/format/format-bytes';
import { useLocale } from '../../shared/hooks/use-locale';
import { useTranslate } from '../../shared/hooks/use-translate';
import { useTranslateIssue } from '../../shared/hooks/use-translate-issue';

type ResultsScreenProps = {
	compresses: boolean;
	finished: FinishedTask;
	onDone: () => void;
};

const showInFolder = (path: string) => void window.desktop.files.showInFolder(path);

/** What a task made: sizes (and savings, when it compressed), and the files it could not shrink or process. */
export const ResultsScreen = ({ compresses, finished, onDone }: ResultsScreenProps) => {
	const locale = useLocale();
	const t = useTranslate();
	const translateIssue = useTranslateIssue();
	const { issues, outputs } = finished;
	const { inputBytes, outputBytes, savedPercent } = totalSizes(outputs);
	const [first] = outputs;

	return (
		<section className='flex flex-col gap-8'>
			<div className='flex flex-col gap-2'>
				<h1 className='font-heading text-6xl font-medium tracking-tight'>{outputs.length === 0 ? t('results.nothing') : compresses ? `−${savedPercent}%` : t('results.ready')}</h1>
				{compresses && outputs.length > 0 && <p className='text-muted-foreground'>{`${formatBytes(inputBytes, locale)} → ${formatBytes(outputBytes, locale)}`}</p>}
			</div>
			<ul className='flex flex-col border-t border-foreground'>
				{outputs.map(output => (
					<li className='flex items-center gap-4 border-b py-3 text-sm' key={output.path}>
						<span className='min-w-0 flex-1 truncate'>{fileName(output.path)}</span>
						{compresses && <span className='font-mono text-muted-foreground line-through'>{formatBytes(output.inputBytes, locale)}</span>}
						<span className='font-mono'>{formatBytes(output.outputBytes, locale)}</span>
						{compresses && <span className='w-14 text-right font-mono font-medium'>{`−${totalSizes([output]).savedPercent}%`}</span>}
						<Button onClick={() => showInFolder(output.path)} variant='outline'>
							<FolderIcon />
							{t('results.showInFolder')}
						</Button>
					</li>
				))}
				{issues.map(issue => (
					<li className='flex items-center gap-4 border-b py-3 text-sm' key={`${issue.field}:${issue.key}`}>
						<span className='min-w-0 flex-1 truncate'>{issue.field === null ? '' : fileName(issue.field)}</span>
						{/* Not getting smaller is not a failure: the file is already as small as it gets. */}
						<span className={issue.key.endsWith('.notSmaller') ? 'text-muted-foreground' : 'text-destructive'}>{translateIssue(issue)}</span>
					</li>
				))}
			</ul>
			<div className='flex gap-3'>
				{first !== undefined && <Button onClick={() => showInFolder(first.path)}>{t('results.openFolder')}</Button>}
				<Button onClick={onDone} variant='outline'>
					{t('results.more')}
				</Button>
			</div>
		</section>
	);
};
