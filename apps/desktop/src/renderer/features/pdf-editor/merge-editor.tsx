import { arrayMove } from '@dnd-kit/sortable';
import { useState } from 'react';
import { useStartTask } from '../../shared/hooks/use-start-task';
import { useTranslate } from '../../shared/hooks/use-translate';
import type { PickedFile } from '../../shared/stores/files-store';
import { EditorLayout } from './editor-layout';
import { SortableGrid } from './sortable-grid';
import { thumbnailKey } from './thumbnails-store';

/** Every page of every file, to be put in the order of the merged PDF. */
export const MergeEditor = ({ files, onBack, onStarted }: { files: PickedFile[]; onBack: () => void; onStarted: () => void }) => {
	const [pages, setPages] = useState(() =>
		files.flatMap(file => Array.from({ length: file.pages ?? 0 }, (_, index) => ({ id: thumbnailKey(file.path, index + 1), name: file.name, page: index + 1, path: file.path })))
	);
	const [outputDir, setOutputDir] = useState<string | null>(null);
	const { issue, start, starting } = useStartTask(onStarted);
	const t = useTranslate();
	const unreadable = files.find(file => file.pages === null);

	return (
		<EditorLayout
			action={{
				disabled: starting || unreadable !== undefined || pages.length === 0,
				label: t('merge.action', { count: pages.length }),
				run: () =>
					void start({ compresses: false, label: 'tools.merge', paths: files.map(file => file.path) }, () =>
						window.desktop.pdf.merge({ outputDir, pages: pages.map(({ page, path }) => ({ page, path })) })
					),
			}}
			folder={{ onChange: setOutputDir, value: outputDir }}
			hint={t('merge.hint')}
			issue={unreadable === undefined ? issue : { detail: 'Cannot count its pages', field: unreadable.path, key: 'pdf.invalidFile', params: {} }}
			onBack={onBack}
			title={t('tools.merge')}
		>
			<SortableGrid
				items={pages.map(item => ({ ...item, label: `${item.name} · ${item.page}`, positionLabel: t('merge.position', { name: item.name, page: item.page }) }))}
				onMove={(from, to) => setPages(current => arrayMove(current, from, to))}
			/>
		</EditorLayout>
	);
};
