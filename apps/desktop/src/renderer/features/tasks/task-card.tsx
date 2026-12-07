import { filePercent } from '@kibo/tasks';
import { Button } from '@kibo/ui/components/button';
import { FieldError } from '@kibo/ui/components/field';
import { Progress } from '@kibo/ui/components/progress';
import { Spinner } from '@kibo/ui/components/spinner';
import { XIcon } from 'lucide-react';
import { fileName } from '../../shared/format/file-name';
import { useTranslate } from '../../shared/hooks/use-translate';
import { useTranslateIssue } from '../../shared/hooks/use-translate-issue';
import { type Task, useTasks } from './tasks-store';

/** One task in the queue: each file's progress while it runs, and the way to its results when it ends. */
export const TaskCard = ({ id, task }: { id: string; task: Task }) => {
	const { cancel, dismiss, view } = useTasks();
	const t = useTranslate();
	const translateIssue = useTranslateIssue();
	if (task.details === null) return null;

	const { label, paths } = task.details;
	const done = paths.filter(path => task.files[path] !== undefined && task.files[path].state !== 'working').length;
	const failure = task.finished?.error?.issues[0];

	return (
		<li className='flex flex-col border border-foreground bg-card text-card-foreground shadow-lg'>
			<div className='flex items-center justify-between gap-3 px-4 py-2'>
				<strong className='truncate text-sm font-medium'>{task.finished === null ? `${t(label)} · ${t('tasks.count', { done, total: paths.length })}` : t(label)}</strong>
				{task.finished === null ? (
					<Button onClick={() => void cancel(id)} variant='link'>
						{t('shared.cancel')}
					</Button>
				) : (
					<Button aria-label={t('shared.close')} onClick={() => dismiss(id)} size='icon' variant='ghost'>
						<XIcon />
					</Button>
				)}
			</div>
			{task.finished === null && (
				<ul className='max-h-52 overflow-y-auto'>
					{paths.map(path => {
						const progress = task.files[path];
						const percent = filePercent(progress);
						return (
							<li className='flex flex-col gap-2 border-t px-4 py-3 text-xs' key={path}>
								<span className='flex items-center justify-between gap-3'>
									<span className='truncate'>{fileName(path)}</span>
									{percent === null ? <Spinner /> : <span className='font-mono text-muted-foreground'>{progress === undefined ? t('tasks.waiting') : `${percent}%`}</span>}
								</span>
								<Progress aria-label={fileName(path)} value={percent ?? 0} />
							</li>
						);
					})}
				</ul>
			)}
			{task.finished !== null && (
				<div className='flex flex-col gap-2 border-t px-4 py-3'>
					{failure === undefined ? <Button onClick={() => view(id)}>{t('tasks.viewResults')}</Button> : <FieldError>{translateIssue(failure)}</FieldError>}
				</div>
			)}
		</li>
	);
};
