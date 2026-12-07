import { arrayMove } from '@dnd-kit/sortable';
import { ROTATIONS, type Rotation } from '@kibo/pdf/contract';
import { Button } from '@kibo/ui/components/button';
import { Toggle } from '@kibo/ui/components/toggle';
import { CheckIcon, RotateCwIcon, Trash2Icon } from 'lucide-react';
import { useState } from 'react';
import { useStartTask } from '../../shared/hooks/use-start-task';
import { useTranslate } from '../../shared/hooks/use-translate';
import type { PickedFile } from '../../shared/stores/files-store';
import { EditorLayout } from './editor-layout';
import { SortableGrid } from './sortable-grid';

type Page = { page: number; rotate: Rotation; selected: boolean };

const quarterTurn = (rotate: Rotation): Rotation => ROTATIONS[(ROTATIONS.indexOf(rotate) + 1) % ROTATIONS.length] ?? 0;

/** The pages of one PDF, to be turned, removed, reordered, or taken out into a new one. */
export const OrganizeEditor = ({ file, onBack, onStarted }: { file: PickedFile; onBack: () => void; onStarted: () => void }) => {
	const [pages, setPages] = useState<Page[]>(() => Array.from({ length: file.pages ?? 0 }, (_, index) => ({ page: index + 1, rotate: 0, selected: false })));
	const [outputDir, setOutputDir] = useState<string | null>(null);
	const { issue, start, starting } = useStartTask(onStarted);
	const t = useTranslate();
	const selected = pages.filter(page => page.selected);

	const change = (page: number, patch: Partial<Page>) => setPages(current => current.map(item => (item.page === page ? { ...item, ...patch } : item)));

	const save = (extract: boolean) =>
		void start({ compresses: false, label: 'tools.organize', paths: [file.path] }, () =>
			window.desktop.pdf.organize({ extract, outputDir, pages: (extract ? selected : pages).map(({ page, rotate }) => ({ page, rotate })), path: file.path })
		);

	return (
		<EditorLayout
			action={{ disabled: starting || pages.length === 0, label: t('organize.save'), run: () => save(false) }}
			folder={{ onChange: setOutputDir, value: outputDir }}
			hint={t('organize.hint')}
			issue={file.pages === null ? { detail: 'Cannot count its pages', field: file.path, key: 'pdf.invalidFile', params: {} } : issue}
			onBack={onBack}
			secondary={{ disabled: starting || selected.length === 0, label: t('organize.extract', { count: selected.length }), run: () => save(true) }}
			title={t('tools.organize')}
		>
			<SortableGrid
				items={pages.map(({ page, rotate, selected }) => ({
					controls: (
						<div className='flex justify-between'>
							<Toggle
								className='aria-pressed:bg-primary aria-pressed:text-primary-foreground'
								aria-label={t('organize.select', { page })}
								onPressedChange={pressed => change(page, { selected: pressed })}
								pressed={selected}
								size='sm'
								variant='outline'
							>
								<CheckIcon />
							</Toggle>
							<Button aria-label={t('organize.rotate', { page })} onClick={() => change(page, { rotate: quarterTurn(rotate) })} size='icon-sm' variant='ghost'>
								<RotateCwIcon />
							</Button>
							<Button aria-label={t('organize.delete', { page })} onClick={() => setPages(current => current.filter(item => item.page !== page))} size='icon-sm' variant='ghost'>
								<Trash2Icon />
							</Button>
						</div>
					),
					id: String(page),
					label: `${file.name} · ${page}`,
					page,
					path: file.path,
					positionLabel: t('organize.position', { page }),
					rotate,
					selected,
				}))}
				onMove={(from, to) => setPages(current => arrayMove(current, from, to))}
			/>
		</EditorLayout>
	);
};
