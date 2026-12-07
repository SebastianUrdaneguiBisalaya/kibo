import { isValidRange } from '@kibo/pdf/contract';
import { Button } from '@kibo/ui/components/button';
import { FieldError } from '@kibo/ui/components/field';
import { Input } from '@kibo/ui/components/input';
import { PlusIcon, XIcon } from 'lucide-react';
import { useState } from 'react';
import { useStartTask } from '../../shared/hooks/use-start-task';
import { useTranslate } from '../../shared/hooks/use-translate';
import { useTranslateIssue } from '../../shared/hooks/use-translate-issue';
import type { PickedFile } from '../../shared/stores/files-store';
import { EditorLayout } from './editor-layout';
import { PageThumbnail } from './page-thumbnail';

/** What is typed in the two inputs of a range. */
type Draft = { from: string; id: number; to: string };

/** The pages of one PDF and the ranges that each become a file. */
export const SplitEditor = ({ file, onBack, onStarted }: { file: PickedFile; onBack: () => void; onStarted: () => void }) => {
	const total = file.pages ?? 0;
	const [drafts, setDrafts] = useState<Draft[]>([{ from: '1', id: 0, to: String(total) }]);
	const [outputDir, setOutputDir] = useState<string | null>(null);
	const { issue, start, starting } = useStartTask(onStarted);
	const t = useTranslate();
	const translateIssue = useTranslateIssue();

	const ranges = drafts.map(({ from, to }) => ({ from: Number(from), to: Number(to) }));
	const valid = ranges.every(range => isValidRange(range, total));

	const edit = (id: number, change: Partial<Draft>) => setDrafts(current => current.map(draft => (draft.id === id ? { ...draft, ...change } : draft)));

	return (
		<EditorLayout
			action={{
				disabled: starting || total === 0 || !valid,
				label: t('split.action', { count: drafts.length }),
				run: () => void start({ compresses: false, label: 'tools.split', paths: [file.path] }, () => window.desktop.pdf.split({ outputDir, path: file.path, ranges })),
			}}
			folder={{ onChange: setOutputDir, value: outputDir }}
			hint={t('split.hint', { name: file.name })}
			issue={total === 0 ? { detail: 'Cannot count its pages', field: file.path, key: 'pdf.invalidFile', params: {} } : issue}
			onBack={onBack}
			title={t('tools.split')}
		>
			<div className='grid grid-cols-2 gap-10'>
				<ol className='grid max-h-[55vh] grid-cols-3 content-start gap-3 overflow-y-auto'>
					{Array.from({ length: total }, (_, index) => index + 1).map(page => (
						<li className='flex flex-col gap-1 text-center' key={page}>
							<PageThumbnail page={page} path={file.path} />
							<span className='font-mono text-xs text-muted-foreground'>{page}</span>
						</li>
					))}
				</ol>
				<div className='flex max-h-[55vh] flex-col gap-3 overflow-y-auto'>
					{drafts.map((draft, index) => {
						const range = ranges[index] ?? { from: 0, to: 0 };
						return (
							<div className='flex flex-col gap-1 border-b pb-3' key={draft.id}>
								<div className='flex items-center gap-4 text-sm'>
									<strong className='flex-1 font-medium'>{t('split.part', { number: index + 1 })}</strong>
									{(['from', 'to'] as const).map(end => (
										<label className='flex items-center gap-2' key={end}>
											{t(end === 'from' ? 'split.from' : 'split.to')}
											<Input
												aria-invalid={!isValidRange(range, total)}
												className='h-8 w-16 text-center font-mono'
												inputMode='numeric'
												onChange={event => edit(draft.id, { [end]: event.target.value })}
												value={draft[end]}
											/>
										</label>
									))}
									<Button
										aria-label={t('split.remove', { number: index + 1 })}
										disabled={drafts.length === 1}
										onClick={() => setDrafts(current => current.filter(other => other.id !== draft.id))}
										size='icon'
										variant='ghost'
									>
										<XIcon />
									</Button>
								</div>
								{!isValidRange(range, total) && (
									<FieldError>{translateIssue({ detail: '', field: null, key: 'pdf.invalidRange', params: { from: draft.from, pages: total, to: draft.to } })}</FieldError>
								)}
							</div>
						);
					})}
					<Button
						className='self-start'
						onClick={() => setDrafts(current => [...current, { from: '1', id: Math.max(...current.map(draft => draft.id)) + 1, to: String(total) }])}
						variant='outline'
					>
						<PlusIcon />
						{t('split.add')}
					</Button>
				</div>
			</div>
		</EditorLayout>
	);
};
